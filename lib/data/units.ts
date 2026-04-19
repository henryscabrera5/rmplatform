// Server-side loader for the units list. Joins property name and current
// tenant (via active lease) so the view can render property/tenant columns
// without extra fetches.

import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/database.types"

export type UnitListItem = {
  id: string
  property_id: string
  property_name: string
  unit_number: string
  status: Enums<"unit_status">
  bedrooms: number | null
  bathrooms: number | null
  sqft: number | null
  rent: number | null
  currency: Tables<"units">["currency"]
  tenant_id: string | null
  tenant_name: string | null
}

export async function getUnits(): Promise<UnitListItem[]> {
  const supabase = await createClient()

  const [{ data: units }, { data: properties }, { data: leases }] =
    await Promise.all([
      supabase.from("units").select("*").order("unit_number"),
      supabase.from("properties").select("id, name"),
      supabase
        .from("leases")
        .select("unit_id, tenant_id, status, tenants ( id, first_name, last_name )")
        .in("status", ["active", "expiring_soon"]),
    ])

  const propertyNameById = new Map((properties ?? []).map((p) => [p.id, p.name]))
  const tenantByUnit = new Map<
    string,
    { id: string; first_name: string; last_name: string }
  >()
  ;(leases ?? []).forEach((l) => {
    const row = l as unknown as {
      unit_id: string
      tenants: { id: string; first_name: string; last_name: string } | null
    }
    if (row.tenants && !tenantByUnit.has(row.unit_id)) {
      tenantByUnit.set(row.unit_id, row.tenants)
    }
  })

  return (units ?? []).map<UnitListItem>((u) => {
    const tenant = tenantByUnit.get(u.id) ?? null
    return {
      id: u.id,
      property_id: u.property_id,
      property_name: propertyNameById.get(u.property_id) ?? "—",
      unit_number: u.unit_number,
      status: u.status,
      bedrooms: u.bedrooms,
      bathrooms: u.bathrooms ? Number(u.bathrooms) : null,
      sqft: u.sqft,
      rent: u.rent ? Number(u.rent) : null,
      currency: u.currency,
      tenant_id: tenant?.id ?? null,
      tenant_name: tenant ? `${tenant.first_name} ${tenant.last_name}` : null,
    }
  })
}
