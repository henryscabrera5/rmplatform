// Server-side loader for the maintenance Kanban board.

import { createClient } from "@/lib/supabase/server"
import type { Enums } from "@/lib/database.types"

export type MaintenanceItem = {
  id: string
  title: string
  description: string | null
  priority: Enums<"maintenance_priority">
  status: Enums<"maintenance_status">
  source: Enums<"message_channel">
  property_id: string
  property_name: string
  unit_id: string | null
  unit_number: string | null
  tenant_id: string | null
  tenant_name: string | null
  assigned_to: string | null
  created_at: string
}

export async function getMaintenance(): Promise<MaintenanceItem[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("maintenance_requests")
    .select(
      "id, title, description, priority, status, source, property_id, unit_id, tenant_id, assigned_to, created_at, properties ( name ), units ( unit_number ), tenants ( first_name, last_name )",
    )
    .order("created_at", { ascending: false })

  return ((data ?? []) as unknown as Array<{
    id: string
    title: string
    description: string | null
    priority: Enums<"maintenance_priority">
    status: Enums<"maintenance_status">
    source: Enums<"message_channel">
    property_id: string
    unit_id: string | null
    tenant_id: string | null
    assigned_to: string | null
    created_at: string
    properties: { name: string } | null
    units: { unit_number: string } | null
    tenants: { first_name: string; last_name: string } | null
  }>).map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    priority: m.priority,
    status: m.status,
    source: m.source,
    property_id: m.property_id,
    property_name: m.properties?.name ?? "—",
    unit_id: m.unit_id,
    unit_number: m.units?.unit_number ?? null,
    tenant_id: m.tenant_id,
    tenant_name: m.tenants
      ? `${m.tenants.first_name} ${m.tenants.last_name}`
      : null,
    assigned_to: m.assigned_to,
    created_at: m.created_at,
  }))
}
