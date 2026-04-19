// Server-side Supabase client. Use from Server Components, Route Handlers,
// Server Actions, and Middleware. Each helper reads cookies from Next.js so
// auth sessions are threaded through SSR correctly.

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import type { Database } from "@/lib/database.types"

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // `set` can throw in Server Components; safe to ignore — the
            // middleware refreshes the session.
          }
        },
      },
    },
  )
}
