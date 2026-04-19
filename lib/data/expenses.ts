// Server-side loader for the expenses list.

import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/database.types"

export type ExpenseListItem = {
  id: string
  property_id: string
  property_name: string
  category: Enums<"expense_category">
  vendor: string | null
  amount: number
  currency: Tables<"expenses">["currency"]
  date: string
  description: string | null
}

export async function getExpenses(): Promise<ExpenseListItem[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("expenses")
    .select(
      "id, property_id, category, vendor, amount, currency, date, description, properties ( name )",
    )
    .order("date", { ascending: false })

  return ((data ?? []) as unknown as Array<{
    id: string
    property_id: string
    category: Enums<"expense_category">
    vendor: string | null
    amount: string | number
    currency: Tables<"expenses">["currency"]
    date: string
    description: string | null
    properties: { name: string } | null
  }>).map((e) => ({
    id: e.id,
    property_id: e.property_id,
    property_name: e.properties?.name ?? "—",
    category: e.category,
    vendor: e.vendor,
    amount: Number(e.amount),
    currency: e.currency,
    date: e.date,
    description: e.description,
  }))
}
