-- =============================================================================
-- RMPlatform · 0004 receipts storage bucket
-- Private bucket for payment receipts. Path convention:
--   <owner_id>/<lease_id>/<uuid>-<sanitized-filename>
-- The first path segment must equal the caller's owner_id; RLS enforces this
-- so owners can only read/write their own receipts. Service role bypasses.
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

-- Drop any stale policies (safe on first run — ignores missing).
drop policy if exists "receipts owner read"   on storage.objects;
drop policy if exists "receipts owner insert" on storage.objects;
drop policy if exists "receipts owner update" on storage.objects;
drop policy if exists "receipts owner delete" on storage.objects;

create policy "receipts owner read"
  on storage.objects for select
  using (
    bucket_id = 'receipts'
    and (
      auth_is_admin()
      or (storage.foldername(name))[1] = auth_owner_id()::text
    )
  );

create policy "receipts owner insert"
  on storage.objects for insert
  with check (
    bucket_id = 'receipts'
    and (
      auth_is_admin()
      or (storage.foldername(name))[1] = auth_owner_id()::text
    )
  );

create policy "receipts owner update"
  on storage.objects for update
  using (
    bucket_id = 'receipts'
    and (
      auth_is_admin()
      or (storage.foldername(name))[1] = auth_owner_id()::text
    )
  );

create policy "receipts owner delete"
  on storage.objects for delete
  using (
    bucket_id = 'receipts'
    and (
      auth_is_admin()
      or (storage.foldername(name))[1] = auth_owner_id()::text
    )
  );

-- Helper view for the reminder Edge Function: payments that are due soon
-- (next 3 days) or already overdue, with joined tenant email/phone and
-- property/unit labels so reminders can be sent without a second round-trip.
create or replace view payments_needing_reminder as
  select
    p.id           as payment_id,
    p.owner_id,
    p.lease_id,
    p.due_date,
    p.amount,
    p.currency,
    p.status,
    t.id           as tenant_id,
    t.first_name   as tenant_first_name,
    t.last_name    as tenant_last_name,
    t.email        as tenant_email,
    t.phone        as tenant_phone,
    pr.name        as property_name,
    u.unit_number  as unit_number,
    o.full_name    as owner_name,
    o.email        as owner_email,
    (p.due_date - current_date) as days_until_due
  from payments p
  join tenants    t  on t.id  = p.tenant_id
  join properties pr on pr.id = p.property_id
  join units      u  on u.id  = p.unit_id
  join owners     o  on o.id  = p.owner_id
  where p.status in ('pending', 'overdue', 'partial')
    and p.due_date <= current_date + interval '3 days';

comment on view payments_needing_reminder is
  'Rent payments due in the next 3 days or overdue. Used by the
   payment-reminders Edge Function.';
