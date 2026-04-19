// Server-side loader for the payments list.

import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/database.types"

export type PaymentListItem = {
  id: string
  tenant_id: string
  tenant_name: string
  property_id: string
  property_name: string
  unit_id: string
  unit_number: string
  due_date: string
  paid_date: string | null
  amount: number
  currency: Tables<"payments">["currency"]
  method: Enums<"payment_method"> | null
  status: Enums<"payment_status">
}

export async function getPayments(): Promise<PaymentListItem[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("payments")
    .select(
      "id, tenant_id, property_id, unit_id, amount, currency, due_date, paid_date, status, method, tenants ( first_name, last_name ), properties ( name ), units ( unit_number )",
    )
    .order("due_date", { ascending: false })

  return ((data ?? []) as unknown as Array<{
    id: string
    tenant_id: string
    property_id: string
    unit_id: string
    amount: string | number
    currency: Tables<"payments">["currency"]
    due_date: string
    paid_date: string | null
    status: Enums<"payment_status">
    method: Enums<"payment_method"> | null
    tenants: { first_name: string; last_name: string } | null
    properties: { name: string } | null
    units: { unit_number: string } | null
  }>).map((p) => ({
    id: p.id,
    tenant_id: p.tenant_id,
    tenant_name: p.tenants
      ? `${p.tenants.first_name} ${p.tenants.last_name}`
      : "—",
    property_id: p.property_id,
    property_name: p.properties?.name ?? "—",
    unit_id: p.unit_id,
    unit_number: p.units?.unit_number ?? "—",
    due_date: p.due_date,
    paid_date: p.paid_date,
    amount: Number(p.amount),
    currency: p.currency,
    method: p.method,
    status: p.status,
  }))
}
