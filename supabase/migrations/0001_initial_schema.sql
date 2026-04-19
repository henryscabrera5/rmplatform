-- =============================================================================
-- RMPlatform · 0001 initial schema
-- Real estate management for small Nicaraguan landlords (owner-centric).
-- Property, unit, lease, tenant, payment, expense, maintenance, and document
-- tables with RLS scoped to the owning user (auth.uid() = owner_id).
-- =============================================================================

-- Extensions ------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- Enums -----------------------------------------------------------------------
create type property_status    as enum ('active', 'inactive');
create type property_type      as enum ('apartment', 'single_family', 'condo', 'townhouse', 'commercial');
create type unit_status        as enum ('occupied', 'vacant', 'maintenance');
create type lease_status       as enum ('active', 'expiring_soon', 'expired', 'terminated');
create type payment_status     as enum ('paid', 'overdue', 'partial', 'pending');
create type payment_method     as enum ('bank_transfer', 'check', 'cash', 'online', 'other');
create type maintenance_priority as enum ('low', 'medium', 'high', 'urgent');
create type maintenance_status as enum ('open', 'in_progress', 'closed');
create type document_type      as enum ('lease', 'inspection', 'invoice', 'insurance', 'receipt', 'id', 'other');
create type expense_category   as enum ('maintenance', 'utilities', 'insurance', 'taxes', 'management', 'landscaping', 'other');
create type currency_code      as enum ('USD', 'NIO');
create type message_channel    as enum ('web', 'whatsapp', 'email', 'sms');
create type message_direction  as enum ('inbound', 'outbound');
create type user_role          as enum ('admin', 'owner');

-- Owners ----------------------------------------------------------------------
-- One row per person who logs in. Role=admin sees everything (Henry, platform
-- operator). Role=owner sees only their own portfolio (your parents).
-- Links to auth.users so Supabase Auth is the identity layer, and RLS hangs
-- off owner_id everywhere else.
create table owners (
  id           uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  full_name    text not null,
  email        text unique,      -- used to auto-link on first magic-link login
  phone        text,              -- E.164, e.g. +50588881234
  role         user_role not null default 'owner',
  preferred_language text not null default 'es' check (preferred_language in ('es', 'en')),
  created_at   timestamptz not null default now()
);

-- Properties ------------------------------------------------------------------
create table properties (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references owners(id) on delete cascade,
  name            text not null,
  -- Nicaraguan addresses are descriptive ("de la Rotonda Jean Paul Genie,
  -- 2 cuadras al sur, casa #12"), so we use a single text blob plus structured
  -- fields where they make sense.
  address_line    text not null,
  neighborhood    text,
  city            text not null default 'Managua',
  country         text not null default 'Nicaragua',
  type            property_type not null,
  year_built      integer,
  status          property_status not null default 'active',
  image_url       text,
  default_currency currency_code not null default 'USD',
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index properties_owner_idx on properties(owner_id);

-- Units -----------------------------------------------------------------------
create table units (
  id            uuid primary key default gen_random_uuid(),
  property_id   uuid not null references properties(id) on delete cascade,
  unit_number   text not null,
  status        unit_status not null default 'vacant',
  bedrooms      integer,
  bathrooms     numeric(3,1),
  sqft          integer,      -- optional, some units don't have this recorded
  rent          numeric(12,2),
  currency      currency_code not null default 'USD',
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (property_id, unit_number)
);
create index units_property_idx on units(property_id);

-- Tenants ---------------------------------------------------------------------
create table tenants (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners(id) on delete cascade, -- denormalized for RLS
  first_name   text not null,
  last_name    text not null,
  email        text,
  phone        text,          -- E.164
  id_number    text,          -- cédula
  avatar_url   text,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index tenants_owner_idx on tenants(owner_id);

-- Leases ----------------------------------------------------------------------
create table leases (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null references owners(id) on delete cascade,
  tenant_id         uuid not null references tenants(id) on delete restrict,
  unit_id           uuid not null references units(id) on delete restrict,
  property_id       uuid not null references properties(id) on delete restrict,
  start_date        date not null,
  end_date          date not null,
  monthly_rent      numeric(12,2) not null,
  security_deposit  numeric(12,2) not null default 0,
  currency          currency_code not null default 'USD',
  billing_day       integer not null default 1 check (billing_day between 1 and 28),
  status            lease_status not null default 'active',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index leases_owner_idx on leases(owner_id);
create index leases_tenant_idx on leases(tenant_id);
create index leases_unit_idx on leases(unit_id);

-- Payments --------------------------------------------------------------------
create table payments (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners(id) on delete cascade,
  lease_id     uuid not null references leases(id) on delete cascade,
  tenant_id    uuid not null references tenants(id) on delete restrict,
  unit_id      uuid not null references units(id) on delete restrict,
  property_id  uuid not null references properties(id) on delete restrict,
  amount       numeric(12,2) not null,
  currency     currency_code not null default 'USD',
  due_date     date not null,
  paid_date    date,
  status       payment_status not null default 'pending',
  method       payment_method,
  reference    text,            -- bank ref / check # / etc.
  receipt_url  text,            -- Supabase Storage path
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index payments_owner_idx on payments(owner_id);
create index payments_lease_idx on payments(lease_id);
create index payments_due_idx on payments(due_date);
create index payments_status_idx on payments(status);

-- Expenses --------------------------------------------------------------------
create table expenses (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners(id) on delete cascade,
  property_id  uuid not null references properties(id) on delete cascade,
  unit_id      uuid references units(id) on delete set null,
  category     expense_category not null,
  vendor       text,
  amount       numeric(12,2) not null,
  currency     currency_code not null default 'USD',
  date         date not null,
  description  text,
  receipt_url  text,
  created_at   timestamptz not null default now()
);
create index expenses_owner_idx on expenses(owner_id);
create index expenses_property_idx on expenses(property_id);
create index expenses_date_idx on expenses(date);

-- Maintenance Requests --------------------------------------------------------
create table maintenance_requests (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references owners(id) on delete cascade,
  property_id   uuid not null references properties(id) on delete cascade,
  unit_id       uuid references units(id) on delete set null,
  tenant_id     uuid references tenants(id) on delete set null,
  title         text not null,
  description   text,
  photos        text[] default '{}',   -- Supabase Storage paths
  priority      maintenance_priority not null default 'medium',
  status        maintenance_status not null default 'open',
  assigned_to   text,
  source        message_channel not null default 'web',
  resolved_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index maintenance_owner_idx on maintenance_requests(owner_id);
create index maintenance_property_idx on maintenance_requests(property_id);
create index maintenance_status_idx on maintenance_requests(status);

-- Messages --------------------------------------------------------------------
-- Unified inbox. Tenants can text via WhatsApp or submit through a web form;
-- everything lands here and shows up in the owner dashboard.
create table messages (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references owners(id) on delete cascade,
  tenant_id     uuid references tenants(id) on delete set null,
  property_id   uuid references properties(id) on delete set null,
  unit_id       uuid references units(id) on delete set null,
  channel       message_channel not null,
  direction     message_direction not null,
  from_phone    text,
  from_email    text,
  body          text not null,
  attachments   text[] default '{}',
  read_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index messages_owner_idx on messages(owner_id);
create index messages_tenant_idx on messages(tenant_id);
create index messages_unread_idx on messages(owner_id) where read_at is null;

-- Documents -------------------------------------------------------------------
create table documents (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references owners(id) on delete cascade,
  name                text not null,
  type                document_type not null,
  linked_entity_type  text not null check (linked_entity_type in ('property','unit','tenant','lease','payment','expense','maintenance')),
  linked_entity_id    uuid not null,
  storage_path        text not null,   -- Supabase Storage path
  size_bytes          bigint,
  mime_type           text,
  uploaded_at         timestamptz not null default now()
);
create index documents_owner_idx on documents(owner_id);
create index documents_link_idx on documents(linked_entity_type, linked_entity_id);

-- updated_at triggers ---------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  t text;
begin
  for t in
    select unnest(array['properties','units','tenants','leases','payments','expenses','maintenance_requests'])
  loop
    execute format('create trigger trg_%I_updated before update on %I for each row execute function set_updated_at();', t, t);
  end loop;
end $$;
