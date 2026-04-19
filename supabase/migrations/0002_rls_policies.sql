-- =============================================================================
-- RMPlatform · 0002 row-level security
-- Rule: every row belongs to an owner (owner_id). Owners only see their own
-- rows. Service role bypasses RLS for webhooks (WhatsApp, scheduled jobs).
-- =============================================================================

-- Helper: resolve the owner_id for the currently authenticated user.
create or replace function auth_owner_id() returns uuid
  language sql stable
  as $$
    select id from owners where auth_user_id = auth.uid() limit 1
  $$;

-- Helper: is the current user a platform admin (Henry)?
create or replace function auth_is_admin() returns boolean
  language sql stable
  as $$
    select coalesce(
      (select role = 'admin' from owners where auth_user_id = auth.uid() limit 1),
      false
    )
  $$;

-- Enable RLS on everything
alter table owners               enable row level security;
alter table properties           enable row level security;
alter table units                enable row level security;
alter table tenants              enable row level security;
alter table leases               enable row level security;
alter table payments             enable row level security;
alter table expenses             enable row level security;
alter table maintenance_requests enable row level security;
alter table messages             enable row level security;
alter table documents            enable row level security;

-- Owners table -----------------------------------------------------------------
-- Users can read/update their own owner row. Admins can see/edit all.
create policy "owners self read"
  on owners for select
  using (auth_user_id = auth.uid() or auth_is_admin());

create policy "owners self update"
  on owners for update
  using (auth_user_id = auth.uid() or auth_is_admin());

create policy "owners admin insert"
  on owners for insert
  with check (auth_is_admin());

create policy "owners admin delete"
  on owners for delete
  using (auth_is_admin());

-- Generic owner-scoped policies ----------------------------------------------
-- properties
create policy "properties by owner"
  on properties for all
  using (owner_id = auth_owner_id() or auth_is_admin())
  with check (owner_id = auth_owner_id() or auth_is_admin());

-- units (scoped via property.owner_id — no owner_id column here)
create policy "units by owner"
  on units for all
  using (
    auth_is_admin() or exists (
      select 1 from properties p
      where p.id = units.property_id
        and p.owner_id = auth_owner_id()
    )
  )
  with check (
    auth_is_admin() or exists (
      select 1 from properties p
      where p.id = units.property_id
        and p.owner_id = auth_owner_id()
    )
  );

-- tenants, leases, payments, expenses, maintenance, messages, documents
-- all carry owner_id directly.
do $$
declare
  t text;
begin
  for t in select unnest(array[
    'tenants','leases','payments','expenses',
    'maintenance_requests','messages','documents'
  ])
  loop
    execute format($f$
      create policy "%1$s by owner"
        on %1$s for all
        using (owner_id = auth_owner_id() or auth_is_admin())
        with check (owner_id = auth_owner_id() or auth_is_admin());
    $f$, t);
  end loop;
end $$;

-- Auto-link trigger ----------------------------------------------------------
-- When a new auth.users row is created (first magic-link login), find an
-- existing owners row by email and set auth_user_id. Otherwise create a new
-- owner row with role='owner' so anyone who signs up gets an entry.
create or replace function handle_new_auth_user() returns trigger
  language plpgsql
  security definer set search_path = public
  as $$
begin
  update public.owners
     set auth_user_id = new.id
   where email = new.email
     and auth_user_id is null;

  if not found then
    insert into public.owners (auth_user_id, full_name, email, role)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)), new.email, 'owner');
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_auth_user();
