// Helper for reading the currently-authenticated owner row.
// Relies on RLS + auth_owner_id(): the owners table will only return the
// row matching auth.uid() for regular owners, and all rows for admins (so
// we .limit(1) and pick the first — admins are seeded as their own row).
//
// Wrapped in React's `cache()` so multiple callers in a single request
// (e.g. the page's Promise.all + a child data loader) share one query.

import { cache } from "react"
import { createClient } from "@/lib/supabase/server"

export type CurrentOwner = {
  id: string
  full_name: string
  role: "admin" | "owner"
  email: string | null
}

export const getCurrentOwner = cache(
  async (): Promise<CurrentOwner | null> => {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return null

    // Prefer the owner row tied to this auth user directly.
    const { data: mine } = await supabase
      .from("owners")
      .select("id, full_name, role, email")
      .eq("auth_user_id", user.id)
      .maybeSingle()

    if (mine) return mine as CurrentOwner

    // Fallback: match by email (covers the moment right after first login
    // before the auto-link trigger has run, or seeded rows without auth_user_id).
    if (user.email) {
      const { data: byEmail } = await supabase
        .from("owners")
        .select("id, full_name, role, email")
        .eq("email", user.email)
        .maybeSingle()
      if (byEmail) return byEmail as CurrentOwner
    }

    return null
  },
)
