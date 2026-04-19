"use server"

// Server actions for the tenant inbox:
//   • sendWhatsAppAction         — send a WhatsApp reply to a tenant
//   • markConversationReadAction — mark all inbound messages from a tenant read
//   • promoteToMaintenanceAction — turn an inbound message into a
//                                  maintenance_requests row (manual triage)

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { getCurrentOwner } from "@/lib/data/owner"
import type { Enums } from "@/lib/database.types"

const TWILIO_BASE = "https://api.twilio.com/2010-04-01"

export type SendWhatsAppResult =
  | { ok: true; message_id: string }
  | { ok: false; error: string }

function readTwilio() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID ?? ""
  const authToken = process.env.TWILIO_AUTH_TOKEN ?? ""
  const from = process.env.TWILIO_WHATSAPP_FROM ?? ""
  if (!accountSid || !authToken || !from) return null
  return { accountSid, authToken, from }
}

async function twilioSendWhatsApp(
  env: { accountSid: string; authToken: string; from: string },
  to: string,
  body: string,
) {
  const fullTo = to.startsWith("whatsapp:") ? to : `whatsapp:${to}`
  const res = await fetch(
    `${TWILIO_BASE}/Accounts/${env.accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + Buffer.from(`${env.accountSid}:${env.authToken}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        From: env.from,
        To: fullTo,
        Body: body,
      }),
    },
  )
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    return {
      ok: false as const,
      error: `twilio ${res.status}: ${text.slice(0, 200)}`,
    }
  }
  const json = (await res.json().catch(() => ({}))) as { sid?: string }
  return { ok: true as const, sid: json.sid ?? "" }
}

export async function sendWhatsAppAction(
  tenantId: string,
  body: string,
): Promise<SendWhatsAppResult> {
  const trimmed = body.trim()
  if (!trimmed) return { ok: false, error: "empty_body" }
  if (trimmed.length > 1500) return { ok: false, error: "body_too_long" }

  const owner = await getCurrentOwner()
  if (!owner) return { ok: false, error: "not_authenticated" }

  const supabase = await createClient()
  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, phone, owner_id")
    .eq("id", tenantId)
    .maybeSingle()

  if (!tenant) return { ok: false, error: "tenant_not_found" }
  if (!tenant.phone) return { ok: false, error: "tenant_missing_phone" }

  const twilio = readTwilio()
  if (!twilio) {
    // Dev mode: insert the outbound message but skip the API call so the
    // owner can still see what they typed.
    const { data: dev } = await supabase
      .from("messages")
      .insert({
        owner_id: tenant.owner_id,
        tenant_id: tenant.id,
        channel: "whatsapp",
        direction: "outbound",
        from_phone: null,
        body: trimmed,
        attachments: [],
      })
      .select("id")
      .maybeSingle()
    revalidatePath(`/inbox/${tenantId}`)
    revalidatePath("/inbox")
    return dev
      ? { ok: true, message_id: dev.id }
      : { ok: false, error: "insert_failed" }
  }

  const sendResult = await twilioSendWhatsApp(twilio, tenant.phone, trimmed)
  if (!sendResult.ok) return sendResult

  const { data: inserted, error: insErr } = await supabase
    .from("messages")
    .insert({
      owner_id: tenant.owner_id,
      tenant_id: tenant.id,
      channel: "whatsapp",
      direction: "outbound",
      from_phone: null,
      body: trimmed,
      attachments: [],
    })
    .select("id")
    .maybeSingle()

  if (insErr || !inserted) {
    return { ok: false, error: `db:${insErr?.message ?? "unknown"}` }
  }

  revalidatePath(`/inbox/${tenantId}`)
  revalidatePath("/inbox")

  return { ok: true, message_id: inserted.id }
}

export async function markConversationReadAction(
  tenantId: string,
): Promise<{ ok: true; updated: number } | { ok: false; error: string }> {
  const owner = await getCurrentOwner()
  if (!owner) return { ok: false, error: "not_authenticated" }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("mark_conversation_read", {
    p_tenant_id: tenantId,
  })
  if (error) return { ok: false, error: error.message }

  revalidatePath("/inbox")
  revalidatePath(`/inbox/${tenantId}`)

  return { ok: true, updated: Number(data ?? 0) }
}

export type PromoteResult =
  | { ok: true; request_id: string }
  | { ok: false; error: string }

export async function promoteToMaintenanceAction(
  messageId: string,
  input: {
    title: string
    priority: Enums<"maintenance_priority">
  },
): Promise<PromoteResult> {
  const owner = await getCurrentOwner()
  if (!owner) return { ok: false, error: "not_authenticated" }

  const title = input.title.trim()
  if (!title) return { ok: false, error: "missing_title" }

  const supabase = await createClient()

  const { data: message } = await supabase
    .from("messages")
    .select("id, owner_id, tenant_id, property_id, unit_id, body")
    .eq("id", messageId)
    .maybeSingle()

  if (!message) return { ok: false, error: "message_not_found" }
  if (!message.tenant_id) return { ok: false, error: "message_no_tenant" }

  // Find the tenant's active lease to supply property_id/unit_id when the
  // message itself isn't already linked to one.
  let propertyId = message.property_id
  let unitId = message.unit_id
  if (!propertyId || !unitId) {
    const { data: lease } = await supabase
      .from("leases")
      .select("property_id, unit_id")
      .eq("tenant_id", message.tenant_id)
      .in("status", ["active", "expiring_soon"])
      .order("start_date", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (lease) {
      propertyId = lease.property_id
      unitId = lease.unit_id
    }
  }

  if (!propertyId) return { ok: false, error: "no_property_for_tenant" }

  const { data: req, error: reqErr } = await supabase
    .from("maintenance_requests")
    .insert({
      owner_id: message.owner_id,
      property_id: propertyId,
      unit_id: unitId,
      tenant_id: message.tenant_id,
      title,
      description: message.body,
      priority: input.priority,
      status: "open",
      source: "whatsapp",
    })
    .select("id")
    .maybeSingle()

  if (reqErr || !req) {
    return { ok: false, error: `insert_failed:${reqErr?.message ?? "unknown"}` }
  }

  revalidatePath(`/inbox/${message.tenant_id}`)
  revalidatePath("/maintenance")

  return { ok: true, request_id: req.id }
}
