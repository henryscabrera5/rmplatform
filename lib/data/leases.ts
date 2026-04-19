// Server-side loader for the leases list. Joins tenant/property/unit names
// so the view can render a flat table.

import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/database.types"

export type LeaseListItem = {
  id: string
  tenant_id: string
  tenant_name: string
  property_id: string
  property_name: string
  unit_id: string
  unit_number: string
  start_date: string
  end_date: string
  monthly_rent: number
  security_deposit: number
  currency: Tables<"leases">["currency"]
  status: Enums<"lease_status">
}

export async function getLeases(): Promise<LeaseListItem[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("leases")
    .select(
      "id, tenant_id, property_id, unit_id, start_date, end_date, monthly_rent, security_deposit, currency, status, tenants ( first_name, last_name ), properties ( name ), units ( unit_number )",
    )
    .order("end_date", { ascending: true })

  return ((data ?? []) as unknown as Array<{
    id: string
    tenant_id: string
    property_id: string
    unit_id: string
    start_date: string
    end_date: string
    monthly_rent: string | number
    security_deposit: string | number
    currency: Tables<"leases">["currency"]
    status: Enums<"lease_status">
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
    start_date: l.start_date,
    end_date: l.end_date,
    monthly_rent: Number(l.monthly_rent),
    security_deposit: Number(l.security_deposit),
    currency: l.currency,
    status: l.status,
  }))
}
