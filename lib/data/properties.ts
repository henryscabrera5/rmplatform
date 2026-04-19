// Server-side data loader for the properties list page. Aggregates per-property
// totals (unit counts, occupancy, expected monthly rent) so the view layer
// doesn't have to run a dozen queries.

import { createClient } from "@/lib/supabase/server"
import type { Tables } from "@/lib/database.types"

export type PropertyListItem = {
  id: string
  name: string
  address_line: string
  neighborhood: string | null
  city: string
  country: string
  type: Tables<"properties">["type"]
  default_currency: Tables<"properties">["default_currency"]
  total_units: number
  occupied_units: number
  occupancy_rate: number
  monthly_revenue: number
}

export async function getProperties(): Promise<PropertyListItem[]> {
  const supabase = await createClient()

  const [{ data: properties }, { data: units }, { data: activeLeases }] =
    await Promise.all([
      supabase.from("properties").select("*").order("name"),
      supabase.from("units").select("id, property_id, status"),
      supabase
        .from("leases")
        .select("property_id, monthly_rent, status")
        .in("status", ["active", "expiring_soon"]),
    ])

  return (properties ?? []).map((p) => {
    const pUnits = (units ?? []).filter((u) => u.property_id === p.id)
    const occ = pUnits.filter((u) => u.status === "occupied").length
    const rent = (activeLeases ?? [])
      .filter((l) => l.property_id === p.id)
      .reduce((acc, l) => acc + Number(l.monthly_rent ?? 0), 0)
    return {
      id: p.id,
      name: p.name,
      address_line: p.address_line,
      neighborhood: p.neighborhood,
      city: p.city,
      country: p.country,
      type: p.type,
      default_currency: p.default_currency,
      total_units: pUnits.length,
      occupied_units: occ,
      occupancy_rate: pUnits.length ? Math.round((occ / pUnits.length) * 100) : 0,
      monthly_revenue: rent,
    }
  })
}
