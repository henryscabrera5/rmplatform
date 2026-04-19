// Aggregate loader for a single tenant's detail page. Returns the tenant,
// their current lease + unit + property, recent payments, maintenance
// requests, and linked documents (lease and unit documents).

import { createClient } from "@/lib/supabase/server"
import type { Enums } from "@/lib/database.types"

export type TenantDetailLease = {
  id: string
  start_date: string
  end_date: string
  monthly_rent: number
  security_deposit: number
  currency: Enums<"currency_code">
  status: Enums<"lease_status">
}

export type TenantDetailUnit = {
  id: string
  unit_number: string
  bedrooms: number | null
  bathrooms: number | null
  sqft: number | null
  rent: number | null
  currency: Enums<"currency_code">
}

export type TenantDetailProperty = {
  id: string
  name: string
}

export type TenantDetailPayment = {
  id: string
  due_date: string
  paid_date: string | null
  method: Enums<"payment_method"> | null
  amount: number
  currency: Enums<"currency_code">
  status: Enums<"payment_status">
}

export type TenantDetailMaintenance = {
  id: string
  title: string
  priority: Enums<"maintenance_priority">
  status: Enums<"maintenance_status">
  created_at: string
}

export type TenantDetailDocument = {
  id: string
  name: string
  type: Enums<"document_type">
  uploaded_at: string
  size_bytes: number | null
}

export type TenantDetail = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  lease_status: Enums<"lease_status"> | null
  payment_status: Enums<"payment_status"> | null
  move_in: string | null
  lease: TenantDetailLease | null
  unit: TenantDetailUnit | null
  property: TenantDetailProperty | null
  payments: TenantDetailPayment[]
  maintenance: TenantDetailMaintenance[]
  documents: TenantDetailDocument[]
}

export async function getTenantDetail(id: string): Promise<TenantDetail | null> {
  const supabase = await createClient()

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, first_name, last_name, email, phone")
    .eq("id", id)
    .maybeSingle()

  if (!tenant) return null

  const [
    { data: leases },
    { data: payments },
    { data: maintenance },
  ] = await Promise.all([
    supabase
      .from("leases")
      .select(
        "id, start_date, end_date, monthly_rent, security_deposit, currency, status, unit_id, property_id, units ( id, unit_number, bedrooms, bathrooms, sqft, rent, currency ), properties ( id, name )",
      )
      .eq("tenant_id", id)
      .order("start_date", { ascending: false }),
    supabase
      .from("payments")
      .select("id, due_date, paid_date, method, amount, currency, status")
      .eq("tenant_id", id)
      .order("due_date", { ascending: false }),
    supabase
      .from("maintenance_requests")
      .select("id, title, priority, status, created_at")
      .eq("tenant_id", id)
      .order("created_at", { ascending: false }),
  ])

  type LeaseWithRelations = {
    id: string
    start_date: string
    end_date: string
    monthly_rent: string | number
    security_deposit: string | number
    currency: Enums<"currency_code">
    status: Enums<"lease_status">
    unit_id: string
    property_id: string
    units: {
      id: string
      unit_number: string
      bedrooms: number | null
      bathrooms: number | null
      sqft: number | null
      rent: number | null
      currency: Enums<"currency_code">
    } | null
    properties: { id: string; name: string } | null
  }

  const leaseRows = (leases ?? []) as unknown as LeaseWithRelations[]

  // Pick best lease — active > expiring_soon > expired > terminated.
  const rank = (s: Enums<"lease_status">) =>
    s === "active" ? 3 : s === "expiring_soon" ? 2 : s === "expired" ? 1 : 0
  const bestLease = leaseRows.slice().sort((a, b) => {
    const r = rank(b.status) - rank(a.status)
    if (r !== 0) return r
    return b.start_date.localeCompare(a.start_date)
  })[0]

  const lease: TenantDetailLease | null = bestLease
    ? {
        id: bestLease.id,
        start_date: bestLease.start_date,
        end_date: bestLease.end_date,
        monthly_rent: Number(bestLease.monthly_rent),
        security_deposit: Number(bestLease.security_deposit),
        currency: bestLease.currency,
        status: bestLease.status,
      }
    : null

  const unit: TenantDetailUnit | null = bestLease?.units
    ? {
        id: bestLease.units.id,
        unit_number: bestLease.units.unit_number,
        bedrooms: bestLease.units.bedrooms,
        bathrooms: bestLease.units.bathrooms,
        sqft: bestLease.units.sqft,
        rent:
          bestLease.units.rent !== null ? Number(bestLease.units.rent) : null,
        currency: bestLease.units.currency,
      }
    : null

  const property: TenantDetailProperty | null = bestLease?.properties
    ? { id: bestLease.properties.id, name: bestLease.properties.name }
    : null

  const paymentsOut: TenantDetailPayment[] = (payments ?? []).map((p) => ({
    id: p.id,
    due_date: p.due_date,
    paid_date: p.paid_date,
    method: p.method,
    amount: Number(p.amount),
    currency: p.currency,
    status: p.status,
  }))

  const latestPaymentStatus = paymentsOut[0]?.status ?? null

  // Documents linked to this tenant's lease or unit.
  const entityIds: string[] = []
  if (bestLease?.id) entityIds.push(bestLease.id)
  if (bestLease?.unit_id) entityIds.push(bestLease.unit_id)

  let documents: TenantDetailDocument[] = []
  if (entityIds.length > 0) {
    const { data: docs } = await supabase
      .from("documents")
      .select(
        "id, name, type, uploaded_at, size_bytes, linked_entity_type, linked_entity_id",
      )
      .in("linked_entity_id", entityIds)
      .order("uploaded_at", { ascending: false })

    documents = (docs ?? [])
      .filter(
        (d) =>
          (d.linked_entity_type === "lease" && d.linked_entity_id === bestLease?.id) ||
          (d.linked_entity_type === "unit" && d.linked_entity_id === bestLease?.unit_id),
      )
      .map((d) => ({
        id: d.id,
        name: d.name,
        type: d.type,
        uploaded_at: d.uploaded_at,
        size_bytes: d.size_bytes ? Number(d.size_bytes) : null,
      }))
  }

  return {
    id: tenant.id,
    first_name: tenant.first_name,
    last_name: tenant.last_name,
    email: tenant.email,
    phone: tenant.phone,
    lease_status: lease?.status ?? null,
    payment_status: latestPaymentStatus,
    move_in: bestLease?.start_date ?? null,
    lease,
    unit,
    property,
    payments: paymentsOut,
    maintenance: (maintenance ?? []).map((m) => ({
      id: m.id,
      title: m.title,
      priority: m.priority,
      status: m.status,
      created_at: m.created_at,
    })),
    documents,
  }
}
