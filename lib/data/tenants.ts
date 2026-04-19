// Server-side data loader for the tenants list page. Joins each tenant with
// their current active/expiring lease, its unit and property, and the most
// recent payment to derive the payment-status pill.

import { createClient } from "@/lib/supabase/server"
import type { Enums } from "@/lib/database.types"

export type TenantListItem = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  move_in_date: string | null
  lease_status: Enums<"lease_status"> | null
  payment_status: Enums<"payment_status"> | null
  property_id: string | null
  property_name: string | null
  unit_id: string | null
  unit_number: string | null
}

type LeaseRow = {
  id: string
  tenant_id: string
  property_id: string
  unit_id: string
  start_date: string | null
  status: Enums<"lease_status">
  properties: { id: string; name: string } | null
  units: { id: string; unit_number: string } | null
}

export async function getTenants(): Promise<TenantListItem[]> {
  const supabase = await createClient()

  const { data: tenants } = await supabase
    .from("tenants")
    .select("id, first_name, last_name, email, phone")
    .order("last_name", { ascending: true })

  if (!tenants || tenants.length === 0) return []

  const tenantIds = tenants.map((t) => t.id)

  const [{ data: leases }, { data: payments }] = await Promise.all([
    supabase
      .from("leases")
      .select(
        "id, tenant_id, property_id, unit_id, start_date, status, properties ( id, name ), units ( id, unit_number )",
      )
      .in("tenant_id", tenantIds)
      .order("start_date", { ascending: false }),
    supabase
      .from("payments")
      .select("tenant_id, status, due_date, paid_date")
      .in("tenant_id", tenantIds)
      .order("due_date", { ascending: false }),
  ])

  // Pick each tenant's best lease (prefer active/expiring_soon, else most recent)
  const leaseByTenant = new Map<string, LeaseRow>()
  ;(leases ?? []).forEach((l) => {
    const row = l as unknown as LeaseRow
    const existing = leaseByTenant.get(row.tenant_id)
    if (!existing) {
      leaseByTenant.set(row.tenant_id, row)
      return
    }
    const rank = (s: Enums<"lease_status">) =>
      s === "active" ? 3 : s === "expiring_soon" ? 2 : s === "expired" ? 1 : 0
    if (rank(row.status) > rank(existing.status)) {
      leaseByTenant.set(row.tenant_id, row)
    }
  })

  // Pick each tenant's latest payment for the status pill
  const paymentByTenant = new Map<string, Enums<"payment_status">>()
  ;(payments ?? []).forEach((p) => {
    if (!paymentByTenant.has(p.tenant_id)) {
      paymentByTenant.set(p.tenant_id, p.status)
    }
  })

  return tenants.map<TenantListItem>((t) => {
    const lease = leaseByTenant.get(t.id)
    return {
      id: t.id,
      first_name: t.first_name,
      last_name: t.last_name,
      email: t.email,
      phone: t.phone,
      move_in_date: lease?.start_date ?? null,
      lease_status: lease?.status ?? null,
      payment_status: paymentByTenant.get(t.id) ?? null,
      property_id: lease?.properties?.id ?? null,
      property_name: lease?.properties?.name ?? null,
      unit_id: lease?.units?.id ?? null,
      unit_number: lease?.units?.unit_number ?? null,
    }
  })
}
