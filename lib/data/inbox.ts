// Server-side loaders for the tenant inbox: the conversations list and
// individual message threads.
//
// `getUnreadCount` is called on every AppShell-wrapped page, so it's
// wrapped in React's `cache()` to dedupe within a single request.

import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import type { Enums } from "@/lib/database.types"

export type ConversationRow = {
  tenant_id: string
  tenant_name: string
  tenant_phone: string | null
  last_message_at: string
  last_message_body: string
  last_message_direction: Enums<"message_direction">
  last_message_channel: Enums<"message_channel">
  unread_count: number
  message_count: number
}

export type ThreadMessage = {
  id: string
  body: string
  channel: Enums<"message_channel">
  direction: Enums<"message_direction">
  attachments: string[]
  from_phone: string | null
  from_email: string | null
  read_at: string | null
  created_at: string
}

export type ThreadContext = {
  tenant: {
    id: string
    first_name: string
    last_name: string
    email: string | null
    phone: string | null
  }
  messages: ThreadMessage[]
}

export async function getConversations(): Promise<ConversationRow[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("conversations")
    .select("*")
    .order("last_message_at", { ascending: false })

  return ((data ?? []) as unknown as ConversationRow[]).map((c) => ({
    ...c,
    unread_count: Number(c.unread_count ?? 0),
    message_count: Number(c.message_count ?? 0),
  }))
}

export const getUnreadCount = cache(async (): Promise<number> => {
  const supabase = await createClient()
  const { count } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("direction", "inbound")
    .is("read_at", null)
  return count ?? 0
})

export async function getThread(tenantId: string): Promise<ThreadContext | null> {
  const supabase = await createClient()

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, first_name, last_name, email, phone")
    .eq("id", tenantId)
    .maybeSingle()

  if (!tenant) return null

  const { data: messages } = await supabase
    .from("messages")
    .select(
      "id, body, channel, direction, attachments, from_phone, from_email, read_at, created_at",
    )
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: true })

  return {
    tenant,
    messages: ((messages ?? []) as unknown as ThreadMessage[]).map((m) => ({
      ...m,
      attachments: m.attachments ?? [],
    })),
  }
}
