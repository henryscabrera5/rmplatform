// Server-side data fetchers for the dashboard. RLS does the scoping —
// admins see everything, owners see only their own rows.

import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/database.types"

export type Property = Tables<"properties">
export type Unit = Tables<"units">
export type Tenant = Tables<"tenants">
export type Lease = Tables<"leases">
export type Payment = Tables<"payments">
export type MaintenanceRequest = Tables<"maintenance_requests">

export type RentChartPoint = {
  // ISO year-month like "2026-04" — the widget formats it with the active
  // locale so month names flip between Spanish and English at render time.
  monthIso: string
  expected: number
  collected: number
}

export type DashboardLeaseExpiration = {
  id: string
  tenant_name: string
  property_name: string
  unit_number: string
  end_date: string
  status: Enums<"lease_status">
}

export type DashboardMaintenanceItem = {
  id: string
  title: string
  priority: Enums<"maintenance_priority">
  property_name: string
  unit_number: string | null
  created_at: string
}

// Raw activity data. The widget assembles the human-readable message with
// the active locale so the feed flips between Spanish and English on demand.
export type DashboardActivity =
  | {
      id: string
      kind: "payment"
      icon: "dollar" | "alert" | "check"
      timestamp: string
      payment: {
        tenant_name: string | null
        amount: number
        currency: Enums<"currency_code">
        status: Enums<"payment_status">
      }
    }
  | {
      id: string
      kind: "maintenance"
      icon: "wrench"
      timestamp: string
      maintenance: {
        title: string
        property_name: string | null
        status: Enums<"maintenance_status">
      }
    }

export type DashboardData = {
  currentOwner: {
    full_name: string
    role: "admin" | "owner"
    email: string | null
  } | null
  properties: Property[]
  units: Unit[]
  activeLeases: Lease[]
  monthPayments: Payment[]
  openMaintenance: MaintenanceRequest[]
  totalMonthlyRent: number
  collectedThisMonth: number
  outstandingThisMonth: number
  occupancyRate: number
  totalUnits: number
  occupiedUnits: number
  rentChart: RentChartPoint[]
  expiringLeases: DashboardLeaseExpiration[]
  openMaintenanceDetailed: DashboardMaintenanceItem[]
  recentActivity: DashboardActivity[]
}

function firstOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10)
}
function firstOfNextMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString().slice(0, 10)
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createClient()

  const { data: me } = await supabase
    .from("owners")
    .select("full_name, role, email")
    .limit(1)
    .maybeSingle()

  // Seven-month window for the rent chart.
  const now = new Date()
  const chartStart = new Date(now.getFullYear(), now.getMonth() - 6, 1)
  const chartStartISO = chartStart.toISOString().slice(0, 10)

  const [
    { data: properties },
    { data: units },
    { data: activeLeases },
    { data: monthPayments },
    { data: openMaintenance },
    { data: chartPayments },
    { data: expiringLeasesRows },
    { data: openMaintenanceRows },
    { data: recentPayments },
    { data: recentMaintenance },
  ] = await Promise.all([
    supabase.from("properties").select("*").order("name"),
    supabase.from("units").select("*"),
    supabase.from("leases").select("*").in("status", ["active", "expiring_soon"]),
    supabase
      .from("payments")
      .select("*")
      .gte("due_date", firstOfMonth())
      .lt("due_date", firstOfNextMonth()),
    supabase
      .from("maintenance_requests")
      .select("*")
      .in("status", ["open", "in_progress"])
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("payments")
      .select("amount, status, due_date")
      .gte("due_date", chartStartISO),
    supabase
      .from("leases")
      .select(
        "id, end_date, status, tenants ( first_name, last_name ), properties ( name ), units ( unit_number )",
      )
      .in("status", ["expiring_soon", "expired"])
      .order("end_date", { ascending: true })
      .limit(4),
    supabase
      .from("maintenance_requests")
      .select(
        "id, title, priority, created_at, properties ( name ), units ( unit_number )",
      )
      .in("status", ["open", "in_progress"])
      .order("created_at", { ascending: false })
      .limit(4),
    supabase
      .from("payments")
      .select(
        "id, status, amount, currency, paid_date, due_date, tenants ( first_name, last_name )",
      )
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("maintenance_requests")
      .select("id, title, status, created_at, updated_at, properties ( name )")
      .order("updated_at", { ascending: false })
      .limit(5),
  ])

  const totalMonthlyRent = (activeLeases ?? []).reduce(
    (acc, l) => acc + Number(l.monthly_rent ?? 0),
    0,
  )

  const collectedThisMonth = (monthPayments ?? [])
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + Number(p.amount), 0)

  const outstandingThisMonth = (monthPayments ?? [])
    .filter(
      (p) =>
        p.status === "overdue" || p.status === "partial" || p.status === "pending",
    )
    .reduce((acc, p) => acc + Number(p.amount), 0)

  const totalUnits = (units ?? []).length
  const occupiedUnits = (units ?? []).filter((u) => u.status === "occupied").length
  const occupancyRate = totalUnits ? Math.round((occupiedUnits / totalUnits) * 100) : 0

  // Build rent chart: 7 monthly buckets, collected (paid) and expected (sum of all).
  // The widget formats monthIso with the active locale at render time.
  const buckets: RentChartPoint[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(chartStart.getFullYear(), chartStart.getMonth() + i, 1)
    const monthIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    buckets.push({
      monthIso,
      expected: 0,
      collected: 0,
    })
  }
  ;(chartPayments ?? []).forEach((p) => {
    const d = new Date(p.due_date)
    const idx =
      (d.getFullYear() - chartStart.getFullYear()) * 12 +
      (d.getMonth() - chartStart.getMonth())
    if (idx < 0 || idx >= buckets.length) return
    const amt = Number(p.amount)
    buckets[idx].expected += amt
    if (p.status === "paid") buckets[idx].collected += amt
  })

  // Expiring leases.
  type LeaseRow = {
    id: string
    end_date: string
    status: Enums<"lease_status">
    tenants: { first_name: string; last_name: string } | null
    properties: { name: string } | null
    units: { unit_number: string } | null
  }
  const expiringLeases: DashboardLeaseExpiration[] = (
    (expiringLeasesRows ?? []) as unknown as LeaseRow[]
  ).map((l) => ({
    id: l.id,
    tenant_name: l.tenants
      ? `${l.tenants.first_name} ${l.tenants.last_name}`
      : "—",
    property_name: l.properties?.name ?? "—",
    unit_number: l.units?.unit_number ?? "—",
    end_date: l.end_date,
    status: l.status,
  }))

  // Open maintenance detailed.
  type MaintRow = {
    id: string
    title: string
    priority: Enums<"maintenance_priority">
    created_at: string
    properties: { name: string } | null
    units: { unit_number: string } | null
  }
  const openMaintenanceDetailed: DashboardMaintenanceItem[] = (
    (openMaintenanceRows ?? []) as unknown as MaintRow[]
  ).map((m) => ({
    id: m.id,
    title: m.title,
    priority: m.priority,
    property_name: m.properties?.name ?? "—",
    unit_number: m.units?.unit_number ?? null,
    created_at: m.created_at,
  }))

  // Recent activity: merge recent payments + maintenance, sort by timestamp, top 6.
  type RecentPayment = {
    id: string
    status: Enums<"payment_status">
    amount: string | number
    currency: Enums<"currency_code">
    paid_date: string | null
    due_date: string
    tenants: { first_name: string; last_name: string } | null
  }
  type RecentMaint = {
    id: string
    title: string
    status: Enums<"maintenance_status">
    created_at: string
    updated_at: string
    properties: { name: string } | null
  }

  const paymentActivity: DashboardActivity[] = (
    (recentPayments ?? []) as unknown as RecentPayment[]
  ).map((p) => {
    const tenant = p.tenants
      ? `${p.tenants.first_name} ${p.tenants.last_name}`
      : null
    const icon: "dollar" | "alert" | "check" =
      p.status === "paid" ? "check" : p.status === "overdue" ? "alert" : "dollar"
    return {
      id: `pay-${p.id}`,
      kind: "payment",
      icon,
      timestamp: p.paid_date ?? p.due_date,
      payment: {
        tenant_name: tenant,
        amount: Number(p.amount),
        currency: p.currency,
        status: p.status,
      },
    }
  })

  const maintenanceActivity: DashboardActivity[] = (
    (recentMaintenance ?? []) as unknown as RecentMaint[]
  ).map((m) => ({
    id: `maint-${m.id}`,
    kind: "maintenance",
    icon: "wrench",
    timestamp: m.updated_at ?? m.created_at,
    maintenance: {
      title: m.title,
      property_name: m.properties?.name ?? null,
      status: m.status,
    },
  }))

  const recentActivity: DashboardActivity[] = [
    ...paymentActivity,
    ...maintenanceActivity,
  ]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 6)

  return {
    currentOwner: me ?? null,
    properties: properties ?? [],
    units: units ?? [],
    activeLeases: activeLeases ?? [],
    monthPayments: monthPayments ?? [],
    openMaintenance: openMaintenance ?? [],
    totalMonthlyRent,
    collectedThisMonth,
    outstandingThisMonth,
    occupancyRate,
    totalUnits,
    occupiedUnits,
    rentChart: buckets,
    expiringLeases,
    openMaintenanceDetailed,
    recentActivity,
  }
}
