// RMPlatform · payment-reminders Edge Function
//
// Scheduled by supabase/migrations/0005_reminders_cron.sql to run at
// 09:00 America/Managua on the 1st and 5th of each month.
//
// Behavior:
//   1. Queries public.payments_needing_reminder (pending/overdue/partial
//      payments due in the next 3 days or already overdue).
//   2. Transitions any row whose due_date has passed and is still 'pending'
//      to 'overdue' so the owner's dashboard reflects reality.
//   3. Sends email reminders to the tenant via RESEND (if RESEND_API_KEY is
//      configured). WhatsApp is wired in a later task (#9).
//   4. Returns a JSON summary so the cron invocation logs are readable.
//
// Env vars (set in Supabase dashboard → Edge Functions → Secrets):
//   SUPABASE_URL              (auto)
//   SUPABASE_SERVICE_ROLE_KEY (auto)
//   RESEND_API_KEY            optional — if absent, emails are logged only
//   REMINDER_FROM_EMAIL       optional — defaults to reminders@rm-platform.app

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? ""
const FROM_EMAIL = Deno.env.get("REMINDER_FROM_EMAIL") ?? "reminders@rm-platform.app"

type ReminderRow = {
  payment_id: string
  owner_id: string
  lease_id: string
  due_date: string
  amount: number
  currency: "USD" | "NIO"
  status: "pending" | "overdue" | "partial"
  tenant_id: string
  tenant_first_name: string
  tenant_last_name: string
  tenant_email: string | null
  tenant_phone: string | null
  property_name: string
  unit_number: string
  owner_name: string
  owner_email: string | null
  days_until_due: number
}

function fmtMoney(amount: number, currency: "USD" | "NIO") {
  try {
    return new Intl.NumberFormat("es-NI", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

function renderEmail(row: ReminderRow) {
  const tenantName = `${row.tenant_first_name} ${row.tenant_last_name}`
  const overdue = row.days_until_due < 0
  const daysWord = overdue
    ? `${Math.abs(row.days_until_due)} día(s) de atraso`
    : row.days_until_due === 0
      ? "hoy"
      : `en ${row.days_until_due} día(s)`

  const subject = overdue
    ? `Recordatorio: pago de renta vencido (${row.property_name} · Unidad ${row.unit_number})`
    : `Recordatorio: pago de renta próximo (${row.property_name} · Unidad ${row.unit_number})`

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; color: #111; max-width: 560px;">
      <p>Hola ${tenantName},</p>
      <p>
        Este es un recordatorio amable de ${row.owner_name}: tu pago de renta
        por <strong>${fmtMoney(row.amount, row.currency)}</strong>
        vence ${daysWord} (<strong>${row.due_date}</strong>) —
        ${row.property_name}, Unidad ${row.unit_number}.
      </p>
      <p>
        Si ya realizaste el pago, por favor ignora este mensaje. Si tienes
        alguna pregunta, responde a este correo.
      </p>
      <p>Gracias,<br/>${row.owner_name}</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
      <p style="font-size: 12px; color: #888;">
        Hi ${tenantName}, this is a reminder that your rent payment of
        ${fmtMoney(row.amount, row.currency)} is due
        ${overdue ? `${Math.abs(row.days_until_due)} day(s) overdue` : row.days_until_due === 0 ? "today" : `in ${row.days_until_due} day(s)`}
        (${row.due_date}) for ${row.property_name}, Unit ${row.unit_number}.
      </p>
    </div>
  `

  return { subject, html }
}

async function sendEmailViaResend(
  to: string,
  subject: string,
  html: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!RESEND_KEY) {
    console.log(`[email-noop] would send to ${to}: ${subject}`)
    return { ok: true }
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => "")
    return { ok: false, error: `resend ${res.status}: ${body.slice(0, 200)}` }
  }

  return { ok: true }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 })
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  })

  // 1. Transition still-pending past-due payments to 'overdue'.
  const { data: transitioned, error: txErr } = await supabase
    .from("payments")
    .update({ status: "overdue" })
    .eq("status", "pending")
    .lt("due_date", new Date().toISOString().slice(0, 10))
    .select("id")

  if (txErr) {
    console.error("Failed to transition overdue payments:", txErr)
  }

  // 2. Pull all rows that need a reminder.
  const { data: rows, error: qErr } = await supabase
    .from("payments_needing_reminder")
    .select("*")

  if (qErr) {
    return new Response(
      JSON.stringify({ ok: false, error: qErr.message }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    )
  }

  const reminders = (rows ?? []) as ReminderRow[]

  // 3. Send emails. Skip rows missing a tenant email (nothing to send to
  //    until WhatsApp is wired via task #9).
  const results: Array<{ payment_id: string; to: string; ok: boolean; error?: string }> = []

  for (const row of reminders) {
    if (!row.tenant_email) {
      results.push({ payment_id: row.payment_id, to: "(no email)", ok: false, error: "missing tenant email" })
      continue
    }
    const { subject, html } = renderEmail(row)
    const send = await sendEmailViaResend(row.tenant_email, subject, html)
    results.push({
      payment_id: row.payment_id,
      to: row.tenant_email,
      ok: send.ok,
      ...(send.ok ? {} : { error: send.error }),
    })
  }

  return new Response(
    JSON.stringify({
      ok: true,
      transitioned: transitioned?.length ?? 0,
      considered: reminders.length,
      sent: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  )
})
