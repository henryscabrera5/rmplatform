-- =============================================================================
-- RMPlatform · 0003 seed the 7 Managua properties
-- Runs after your parents' owner row is created (via auth signup) OR you can
-- claim them later by updating owner_id. For now we stash them under a
-- placeholder "pending_setup" owner so the UI has data to render.
-- =============================================================================

-- Seed Henry as platform admin. auth_user_id is linked automatically on his
-- first magic-link login via the handle_new_auth_user() trigger in 0002.
insert into owners (id, auth_user_id, full_name, email, role, preferred_language)
values (
  '00000000-0000-0000-0000-0000000000a1',
  null,
  'Henry Cabrera',
  'henryscabrera5@gmail.com',
  'admin',
  'en'
)
on conflict (id) do nothing;

-- Placeholder parent-owner row that will hold the 7 Managua properties until
-- the parents get their own accounts. Henry (admin) can reassign owner_id
-- later from the UI; RLS lets admins do that freely.
insert into owners (id, auth_user_id, full_name, email, role, preferred_language)
values (
  '00000000-0000-0000-0000-000000000001',
  null,
  'Familia Cabrera (padres)',
  null,
  'owner',
  'es'
)
on conflict (id) do nothing;

-- Bosques de La Estancia (townhouse complex, 5 units) ------------------------
insert into properties (id, owner_id, name, address_line, neighborhood, city, type, default_currency, notes)
values (
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'Bosques de La Estancia',
  'Residencial Bosques de La Estancia',
  'La Estancia',
  'Managua',
  'townhouse',
  'USD',
  'Complejo de 5 townhouses'
)
on conflict (id) do nothing;

insert into units (property_id, unit_number, status, bedrooms, bathrooms, currency) values
  ('10000000-0000-0000-0000-000000000001', 'Casa 1', 'vacant', 3, 2.5, 'USD'),
  ('10000000-0000-0000-0000-000000000001', 'Casa 2', 'vacant', 3, 2.5, 'USD'),
  ('10000000-0000-0000-0000-000000000001', 'Casa 3', 'vacant', 3, 2.5, 'USD'),
  ('10000000-0000-0000-0000-000000000001', 'Casa 4', 'vacant', 3, 2.5, 'USD'),
  ('10000000-0000-0000-0000-000000000001', 'Casa 5', 'vacant', 3, 2.5, 'USD')
on conflict do nothing;

-- Las Cañadas (single house) -------------------------------------------------
insert into properties (id, owner_id, name, address_line, neighborhood, city, type, default_currency)
values (
  '10000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  'Las Cañadas',
  'Residencial Las Cañadas',
  'Las Cañadas',
  'Managua',
  'single_family',
  'USD'
)
on conflict (id) do nothing;

insert into units (property_id, unit_number, status, currency)
values ('10000000-0000-0000-0000-000000000002', 'Casa principal', 'vacant', 'USD')
on conflict do nothing;

-- Los Almendros (single house) -----------------------------------------------
insert into properties (id, owner_id, name, address_line, neighborhood, city, type, default_currency)
values (
  '10000000-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000001',
  'Los Almendros',
  'Residencial Los Almendros',
  'Los Almendros',
  'Managua',
  'single_family',
  'USD'
)
on conflict (id) do nothing;

insert into units (property_id, unit_number, status, currency)
values ('10000000-0000-0000-0000-000000000003', 'Casa principal', 'vacant', 'USD')
on conflict do nothing;
