// Lightweight loader for the lease picker inside the "Log payment" dialog.
// Returns only active/expiring leases, with joined tenant/property/unit
// labels so the form can show a friendly option like
//   "María Torres — Casa Monte Verde · Unidad 2A (U$500/mo)".

import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/database.types"

export type ActiveLeaseOption = {
  id: string
  tenant_id: string
  tenant_name: string
  property_id: string
  property_name: string
  unit_id: string
  unit_number: string
  monthly_rent: number
  currency: Tables<"leases">["currency"]
  status: Enums<"lease_status">
  billing_day: number
}

export async function getActiveLeaseOptions(): Promise<ActiveLeaseOption[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("leases")
    .select(
      "id, tenant_id, property_id, unit_id, monthly_rent, currency, status, billing_day, tenants ( first_name, last_name ), properties ( name ), units ( unit_number )",
    )
    .in("status", ["active", "expiring_soon"])
    .order("start_date", { ascending: false })

  return ((data ?? []) as unknown as Array<{
    id: string
    tenant_id: string
    property_id: string
    unit_id: string
    monthly_rent: string | number
    currency: Tables<"leases">["currency"]
    status: Enums<"lease_status">
    billing_day: number
    tenants: { first_name: string; last_name: string } | null
    properties: { name: string } | null
    units: { unit_number: string } | null
  }>).map((l) => ({
    id: l.id,
    tenant_id: l.tenant_id,
    tenant_name: l.tenants
      ? `${l.tenants.first_name} ${l.tenants.last_name}`
      : "—",
    property_id: l.property_id,
    property_name: l.properties?.name ?? "—",
    unit_id: l.unit_id,
    unit_number: l.units?.unit_number ?? "—",
    monthly_rent: Number(l.monthly_rent),
    currency: l.currency,
    status: l.status,
    billing_day: l.billing_day,
  }))
}
