# payment-reminders

Edge Function that sends rent-payment reminders to tenants.

## Deploy

```bash
supabase functions deploy payment-reminders --no-verify-jwt
```

The `--no-verify-jwt` flag is safe because the cron job supplies the
service-role key as a bearer token (see `0005_reminders_cron.sql`).

## Environment

Set in the Supabase dashboard → **Edge Functions → payment-reminders → Secrets**:

| Variable                    | Required | Purpose                                                |
| --------------------------- | -------- | ------------------------------------------------------ |
| `RESEND_API_KEY`            | optional | Resend API key. If absent, reminders are logged only.  |
| `REMINDER_FROM_EMAIL`       | optional | From address. Defaults to `reminders@rm-platform.app`. |

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically.

## Schedule

Runs at **09:00 America/Managua** (15:00 UTC) on the **1st** and **5th** of
every month. See `supabase/migrations/0005_reminders_cron.sql`.

## Behavior

1. Flips any `pending` payments whose `due_date` has passed to `overdue`.
2. Reads `public.payments_needing_reminder` — rows due in the next 3 days
   or already overdue.
3. Sends a bilingual (Spanish-first, English footer) email reminder to each
   tenant via Resend. Rows without a tenant email are skipped — WhatsApp
   delivery is added by task #9.

## Manual trigger

```bash
curl -X POST \
  "https://<project-ref>.supabase.co/functions/v1/payment-reminders" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"trigger":"manual"}'
```
