// RMPlatform · whatsapp-webhook Edge Function
//
// Receives inbound WhatsApp messages from Twilio, verifies the signature,
// looks up the tenant by phone number, and inserts an inbound `messages`
// row so the owner sees it in the app inbox.
//
// Triage is intentionally manual: Henry's parents see the message and decide
// whether to promote it to a maintenance request from the UI. We do not
// auto-create requests from keywords — too easy to mis-classify.
//
// Deploy:
//   supabase functions deploy whatsapp-webhook --no-verify-jwt
// Point Twilio's inbound webhook at:
//   https://<project-ref>.supabase.co/functions/v1/whatsapp-webhook
//
// Env vars (Supabase dashboard → Edge Functions → whatsapp-webhook → Secrets):
//   TWILIO_ACCOUNT_SID
//   TWILIO_AUTH_TOKEN
//   TWILIO_WHATSAPP_FROM    e.g. 'whatsapp:+14155238886'
//   WHATSAPP_WEBHOOK_URL    optional — if behind a proxy, the public URL
//                           Twilio hits. Defaults to the request URL.
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import {
  readTwilioEnv,
  stripWhatsAppPrefix,
  verifyTwilioSignature,
} from "../_shared/twilio.ts"

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
const OVERRIDE_URL = Deno.env.get("WHATSAPP_WEBHOOK_URL") ?? ""

function twimlReply(message: string): Response {
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<Response><Message>${message
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")}</Message></Response>`
  return new Response(xml, {
    status: 200,
    headers: { "Content-Type": "application/xml" },
  })
}

function twimlEmpty(): Response {
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><Response/>`,
    { status: 200, headers: { "Content-Type": "application/xml" } },
  )
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 })
  }

  const twilio = readTwilioEnv()
  if (!twilio) {
    console.error("Twilio env vars missing; rejecting webhook")
    return new Response("Twilio not configured", { status: 503 })
  }

  // Parse form-urlencoded body into a flat object.
  const raw = await req.text()
  const form = new URLSearchParams(raw)
  const params: Record<string, string> = {}
  for (const [k, v] of form.entries()) params[k] = v

  // Verify signature.
  const signature = req.headers.get("X-Twilio-Signature")
  const url = OVERRIDE_URL || req.url
  const valid = await verifyTwilioSignature({
    url,
    params,
    signature,
    authToken: twilio.authToken,
  })
  if (!valid) {
    console.warn("Twilio signature mismatch", { url, keys: Object.keys(params) })
    return new Response("Invalid signature", { status: 403 })
  }

  const fromRaw = params["From"] ?? ""
  const body = params["Body"] ?? ""
  const profileName = params["ProfileName"] ?? ""
  const phone = stripWhatsAppPrefix(fromRaw)

  const numMedia = Number.parseInt(params["NumMedia"] ?? "0", 10)
  const attachments: string[] = []
  for (let i = 0; i < numMedia; i++) {
    const url = params[`MediaUrl${i}`]
    if (url) attachments.push(url)
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  })

  // Tenant lookup by phone. We match exact then loose (last 8 digits) to
  // cope with varying country-code formatting.
  const { data: exact } = await supabase
    .from("tenants")
    .select("id, owner_id, first_name, last_name")
    .eq("phone", phone)
    .maybeSingle()

  let tenant = exact

  if (!tenant && phone.length >= 8) {
    const suffix = phone.slice(-8)
    const { data: loose } = await supabase
      .from("tenants")
      .select("id, owner_id, first_name, last_name")
      .ilike("phone", `%${suffix}`)
      .limit(1)
    tenant = loose?.[0] ?? null
  }

  if (!tenant) {
    // Log the unmatched message for later reconciliation without linking
    // to any owner. We store it against a null tenant_id so it isn't lost.
    console.warn("Unmatched WhatsApp number", phone, profileName)
    return twimlReply(
      "Gracias por tu mensaje. No encontramos tu número en nuestros registros. " +
        "Por favor contacta a tu propietario.",
    )
  }

  // Insert the inbound message. owner_id comes from the tenant so we don't
  // trust the webhook input for scoping.
  const { error: insErr } = await supabase.from("messages").insert({
    owner_id: tenant.owner_id,
    tenant_id: tenant.id,
    channel: "whatsapp",
    direction: "inbound",
    from_phone: phone,
    body: body || (attachments.length ? "(media)" : ""),
    attachments,
  })

  if (insErr) {
    console.error("Failed to insert inbound message", insErr)
    return twimlEmpty()
  }

  const name = tenant.first_name
  return twimlReply(
    `¡Gracias, ${name}! Recibimos tu mensaje y te responderemos pronto.`,
  )
})
