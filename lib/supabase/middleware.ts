// Session-refresh helper used by middleware.ts. Rewrites cookies on every
// request so tokens stay fresh, and redirects unauthenticated users to /login.

import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import type { Database } from "@/lib/database.types"

const PUBLIC_PATHS = [
  "/login",
  "/auth/callback",
  "/auth/error",
  "/auth/reset-password",
]

const SUPABASE_TIMEOUT_MS = 2500

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p))

  // Fast-path: if the caller has no Supabase auth cookies at all, there is
  // nothing to refresh. Skip the round-trip entirely and either let them
  // through (public) or bounce to /login.
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token"))

  if (!hasAuthCookie) {
    if (isPublic) return NextResponse.next({ request })
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    return NextResponse.redirect(url)
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // Race the Supabase auth call against a short timeout so a flaky network
  // or paused project can't take down the whole edge middleware.
  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"] =
    null
  try {
    const result = await Promise.race([
      supabase.auth.getUser(),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("supabase getUser timeout")),
          SUPABASE_TIMEOUT_MS,
        ),
      ),
    ])
    user = result.data.user
  } catch (err) {
    // If we can't confirm the session fast, let the request through rather
    // than timing out the middleware. The server component will run its own
    // auth check with a full request timeout.
    console.warn("[middleware] supabase getUser failed:", err)
    return response
  }

  if (!user && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    return NextResponse.redirect(url)
  }

  if (user && pathname === "/login") {
    const url = request.nextUrl.clone()
    url.pathname = "/"
    return NextResponse.redirect(url)
  }

  return response
}
