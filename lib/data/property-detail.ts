// Aggregate loader for a single property's detail page. Returns everything
// the 5-tab detail view needs in one call. Returns null if the property
// isn't visible to the current owner (RLS will filter it out).

import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/database.types"

export type PropertyDetailUnit = {
  id: string
  unit_number: string
  status: Enums<"unit_status">
  bedrooms: number | null
  bathrooms: number | null
  sqft: number | null
  rent: number | null
  currency: Enums<"currency_code">
  tenant_id: string | null
  tenant_name: string | null
}

export type PropertyDetailTenant = {
  tenant_id: string
  tenant_name: string
  email: string | null
  phone: string | null
  unit_id: string
  unit_number: string
  move_in: string | null
}

export type PropertyDetailPayment = {
  id: string
  tenant_id: string
  tenant_name: string
  due_date: string
  paid_date: string | null
  amount: number
  currency: Enums<"currency_code">
  status: Enums<"payment_status">
}

export type PropertyDetailExpense = {
  id: string
  description: string | null
  category: Enums<"expense_category">
  vendor: string | null
  date: string
  amount: number
  currency: Enums<"currency_code">
}

export type PropertyDetailMaintenance = {
  id: string
  title: string
  unit_number: string | null
  priority: Enums<"maintenance_priority">
  status: Enums<"maintenance_status">
  created_at: string
}

export type PropertyDetailDocument = {
  id: string
  name: string
  type: Enums<"document_type">
  uploaded_at: string
  size_bytes: number | null
}

export type PropertyDetail = {
  id: string
  name: string
  address_line: string
  neighborhood: string | null
  city: string
  country: string
  type: Tables<"properties">["type"]
  default_currency: Enums<"currency_code">
  year_built: number | null
  total_units: number
  occupied_units: number
  occupancy_rate: number
  monthly_revenue: number
  open_requests: number
  units: PropertyDetailUnit[]
  tenants: PropertyDetailTenant[]
  payments: PropertyDetailPayment[]
  expenses: PropertyDetailExpense[]
  maintenance: PropertyDetailMaintenance[]
  documents: PropertyDetailDocument[]
}

export async function getPropertyDetail(
  id: string,
): Promise<PropertyDetail | null> {
  const supabase = await createClient()

  const { data: property } = await supabase
    .from("properties")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (!property) return null

  // Fetch everything in parallel.
  const [
    { data: unitsRows },
    { data: activeLeases },
    { data: paymentsRows },
    { data: expensesRows },
    { data: maintenanceRows },
    { data: documentsRows },
  ] = await Promise.all([
    supabase
      .from("units")
      .select("*")
      .eq("property_id", id)
      .order("unit_number"),
    supabase
      .from("leases")
      .select(
        "id, unit_id, tenant_id, start_date, monthly_rent, status, tenants ( id, first_name, last_name, email, phone )",
      )
      .eq("property_id", id)
      .in("status", ["active", "expiring_soon"]),
    supabase
      .from("payments")
      .select(
        "id, tenant_id, due_date, paid_date, amount, currency, status, tenants ( first_name, last_name )",
      )
      .eq("property_id", id)
      .order("due_date", { ascending: false })
      .limit(20),
    supabase
      .from("expenses")
      .select("id, description, category, vendor, date, amount, currency")
      .eq("property_id", id)
      .order("date", { ascending: false })
      .limit(20),
    supabase
      .from("maintenance_requests")
      .select(
        "id, title, priority, status, created_at, unit_id, units ( unit_number )",
      )
      .eq("property_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("documents")
      .select("id, name, type, uploaded_at, size_bytes")
      .eq("linked_entity_type", "property")
      .eq("linked_entity_id", id)
      .order("uploaded_at", { ascending: false }),
  ])

  type LeaseWithTenant = {
    id: string
    unit_id: string
    tenant_id: string
    start_date: string
    monthly_rent: string | number
    status: Enums<"lease_status">
    tenants: {
      id: string
      first_name: string
      last_name: string
      email: string | null
      phone: string | null
    } | null
  }

  type PaymentWithTenant = {
    id: string
    tenant_id: string
    due_date: string
    paid_date: string | null
    amount: string | number
    currency: Enums<"currency_code">
    status: Enums<"payment_status">
    tenants: { first_name: string; last_name: string } | null
  }

  type MaintenanceWithUnit = {
    id: string
    title: string
    priority: Enums<"maintenance_priority">
    status: Enums<"maintenance_status">
    created_at: string
    unit_id: string | null
    units: { unit_number: string } | null
  }

  const leases = (activeLeases ?? []) as unknown as LeaseWithTenant[]

  // Build unit → current tenant map.
  const unitTenant = new Map<
    string,
    { id: string; name: string; start_date: string }
  >()
  leases.forEach((l) => {
    if (!l.tenants) return
    unitTenant.set(l.unit_id, {
      id: l.tenants.id,
      name: `${l.tenants.first_name} ${l.tenants.last_name}`,
      start_date: l.start_date,
    })
  })

  const units: PropertyDetailUnit[] = (unitsRows ?? []).map((u) => {
    const t = unitTenant.get(u.id)
    return {
      id: u.id,
      unit_number: u.unit_number,
      status: u.status,
      bedrooms: u.bedrooms,
      bathrooms: u.bathrooms,
      sqft: u.sqft,
      rent: u.rent !== null ? Number(u.rent) : null,
      currency: u.currency,
      tenant_id: t?.id ?? null,
      tenant_name: t?.name ?? null,
    }
  })

  // Build tenants list from active leases (dedup by tenant).
  const tenantMap = new Map<string, PropertyDetailTenant>()
  leases.forEach((l) => {
    if (!l.tenants || tenantMap.has(l.tenant_id)) return
    const unit = (unitsRows ?? []).find((u) => u.id === l.unit_id)
    tenantMap.set(l.tenant_id, {
      tenant_id: l.tenants.id,
      tenant_name: `${l.tenants.first_name} ${l.tenants.last_name}`,
      email: l.tenants.email,
      phone: l.tenants.phone,
      unit_id: l.unit_id,
      unit_number: unit?.unit_number ?? "—",
      move_in: l.start_date,
    })
  })

  const payments: PropertyDetailPayment[] = (
    (paymentsRows ?? []) as unknown as PaymentWithTenant[]
  ).map((p) => ({
    id: p.id,
    tenant_id: p.tenant_id,
    tenant_name: p.tenants
      ? `${p.tenants.first_name} ${p.tenants.last_name}`
      : "—",
    due_date: p.due_date,
    paid_date: p.paid_date,
    amount: Number(p.amount),
    currency: p.currency,
    status: p.status,
  }))

  const expenses: PropertyDetailExpense[] = (expensesRows ?? []).map((e) => ({
    id: e.id,
    description: e.description,
    category: e.category,
    vendor: e.vendor,
    date: e.date,
    amount: Number(e.amount),
    currency: e.currency,
  }))

  const maintenance: PropertyDetailMaintenance[] = (
    (maintenanceRows ?? []) as unknown as MaintenanceWithUnit[]
  ).map((m) => ({
    id: m.id,
    title: m.title,
    unit_number: m.units?.unit_number ?? null,
    priority: m.priority,
    status: m.status,
    created_at: m.created_at,
  }))

  const documents: PropertyDetailDocument[] = (documentsRows ?? []).map((d) => ({
    id: d.id,
    name: d.name,
    type: d.type,
    uploaded_at: d.uploaded_at,
    size_bytes: d.size_bytes ? Number(d.size_bytes) : null,
  }))

  const occupied = units.filter((u) => u.status === "occupied").length
  const monthlyRevenue = leases.reduce(
    (acc, l) => acc + Number(l.monthly_rent ?? 0),
    0,
  )
  const openRequests = maintenance.filter((m) => m.status !== "closed").length

  return {
    id: property.id,
    name: property.name,
    address_line: property.address_line,
    neighborhood: property.neighborhood,
    city: property.city,
    country: property.country,
    type: property.type,
    default_currency: property.default_currency,
    year_built: property.year_built,
    total_units: units.length,
    occupied_units: occupied,
    occupancy_rate: units.length ? Math.round((occupied / units.length) * 100) : 0,
    monthly_revenue: monthlyRevenue,
    open_requests: openRequests,
    units,
    tenants: Array.from(tenantMap.values()),
    payments,
    expenses,
    maintenance,
    documents,
  }
}
