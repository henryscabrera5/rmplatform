// Shared Twilio helpers for Supabase Edge Functions.
//
// Why share? Both payment-reminders (outbound WhatsApp) and whatsapp-webhook
// (signature verification) need to talk to Twilio. Keeping the crypto and
// REST call in one place avoids drift.

const TWILIO_BASE = "https://api.twilio.com/2010-04-01"

export type TwilioEnv = {
  accountSid: string
  authToken: string
  from: string // e.g. "whatsapp:+14155238886"
}

export function readTwilioEnv(): TwilioEnv | null {
  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID") ?? ""
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN") ?? ""
  const from = Deno.env.get("TWILIO_WHATSAPP_FROM") ?? ""
  if (!accountSid || !authToken || !from) return null
  return { accountSid, authToken, from }
}

// Verifies a Twilio signature. Twilio signs the full URL plus each
// form-urlencoded parameter sorted by key (concatenated without separators),
// using HMAC-SHA1 with the account's auth token, then base64-encoded.
// See https://www.twilio.com/docs/usage/webhooks/webhooks-security.
export async function verifyTwilioSignature(opts: {
  url: string
  params: Record<string, string>
  signature: string | null
  authToken: string
}): Promise<boolean> {
  if (!opts.signature) return false

  const sortedKeys = Object.keys(opts.params).sort()
  let payload = opts.url
  for (const k of sortedKeys) {
    payload += k + opts.params[k]
  }

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(opts.authToken),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  )
  const macBuf = await crypto.subtle.sign("HMAC", key, encoder.encode(payload))
  const mac = btoa(String.fromCharCode(...new Uint8Array(macBuf)))

  // Constant-time compare.
  if (mac.length !== opts.signature.length) return false
  let diff = 0
  for (let i = 0; i < mac.length; i++) {
    diff |= mac.charCodeAt(i) ^ opts.signature.charCodeAt(i)
  }
  return diff === 0
}

// Sends a WhatsApp message via Twilio's Messages API. Returns the Twilio SID
// of the outgoing message on success.
export async function sendWhatsAppViaTwilio(
  env: TwilioEnv,
  opts: { to: string; body: string },
): Promise<{ ok: true; sid: string } | { ok: false; error: string }> {
  const to = opts.to.startsWith("whatsapp:") ? opts.to : `whatsapp:${opts.to}`
  const body = new URLSearchParams({
    From: env.from,
    To: to,
    Body: opts.body,
  })

  const res = await fetch(
    `${TWILIO_BASE}/Accounts/${env.accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + btoa(`${env.accountSid}:${env.authToken}`),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    },
  )

  if (!res.ok) {
    const text = await res.text().catch(() => "")
    return { ok: false, error: `twilio ${res.status}: ${text.slice(0, 200)}` }
  }

  const json = (await res.json().catch(() => ({}))) as { sid?: string }
  return { ok: true, sid: json.sid ?? "" }
}

// Normalizes a WhatsApp "From" value to a bare E.164 number for tenant lookup.
// "whatsapp:+50588881234" → "+50588881234"
export function stripWhatsAppPrefix(value: string): string {
  return value.startsWith("whatsapp:") ? value.slice("whatsapp:".length) : value
}
