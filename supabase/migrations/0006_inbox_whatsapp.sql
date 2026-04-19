-- =============================================================================
-- RMPlatform · 0006 inbox + WhatsApp
-- Support tables/views for the tenant inbox:
--   • conversations         — one row per tenant with last-message preview
--                             and unread count, scoped to the caller via the
--                             underlying messages RLS.
--   • mark_conversation_read() — sets read_at=now() on all inbound messages
--                                for a tenant in one call.
-- Plus: optional index to speed the inbox queries.
--
-- Twilio credentials (service-role secrets configured in the Supabase
-- dashboard under Edge Functions → whatsapp-webhook / payment-reminders):
--   TWILIO_ACCOUNT_SID
--   TWILIO_AUTH_TOKEN
--   TWILIO_WHATSAPP_FROM   e.g. 'whatsapp:+14155238886'
-- =============================================================================

create index if not exists messages_inbox_idx
  on messages(owner_id, tenant_id, created_at desc)
  where tenant_id is not null;

-- Conversation rollup. Uses security_invoker so the caller's RLS on
-- messages/tenants carries through; admins see everything, owners only their
-- own rows.
create or replace view conversations
  with (security_invoker = true)
  as
  select
    m.owner_id,
    m.tenant_id,
    concat(t.first_name, ' ', t.last_name)        as tenant_name,
    t.phone                                       as tenant_phone,
    max(m.created_at)                             as last_message_at,
    count(*) filter (
      where m.direction = 'inbound' and m.read_at is null
    )                                             as unread_count,
    count(*)                                      as message_count,
    (array_agg(m.body order by m.created_at desc))[1]       as last_message_body,
    (array_agg(m.direction order by m.created_at desc))[1]  as last_message_direction,
    (array_agg(m.channel   order by m.created_at desc))[1]  as last_message_channel
  from messages m
  join tenants t on t.id = m.tenant_id
  where m.tenant_id is not null
  group by m.owner_id, m.tenant_id, t.first_name, t.last_name, t.phone;

comment on view conversations is
  'Per-tenant message rollup for the inbox list. RLS inherits from messages.';

-- Mark every unread inbound message for a tenant as read.
create or replace function mark_conversation_read(p_tenant_id uuid)
  returns integer
  language plpgsql
  security invoker
  as $$
declare
  v_count int;
begin
  update messages
     set read_at = now()
   where tenant_id = p_tenant_id
     and direction = 'inbound'
     and read_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

comment on function mark_conversation_read(uuid) is
  'Sets read_at on all unread inbound messages from a tenant. Returns count.';
