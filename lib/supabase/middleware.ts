// Session-refresh helper used by middleware.ts.
//
// Minimalist: checks for the presence of an sb-*-auth-token cookie and
// redirects on that signal alone. It does NOT call supabase.auth.getUser()
// — that round-trip adds 100-300ms to every authenticated page load and
// the downstream server components will refresh the session themselves
// via the Supabase server client (which writes refreshed cookies through
// the setAll callback in lib/supabase/server.ts).
//
// Guarantees this still provides:
//   • Unauthenticated visitors get redirected to /login before any server
//     component runs.
//   • Authenticated visitors hitting /login get bounced to the dashboard.
//   • Public auth routes (callback, reset-password, error) are always open.
//
// Security note: the cookie-presence check is a routing hint, not proof
// of authentication. RLS on every query is what actually enforces access.

import { NextResponse, type NextRequest } from "next/server"

const PUBLIC_PATHS = [
  "/login",
  "/auth/callback",
  "/auth/error",
  "/auth/reset-password",
]

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p))

  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token"))

  if (!hasAuthCookie && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    return NextResponse.redirect(url)
  }

  if (hasAuthCookie && pathname === "/login") {
    const url = request.nextUrl.clone()
    url.pathname = "/"
    return NextResponse.redirect(url)
  }

  return NextResponse.next({ request })
}
