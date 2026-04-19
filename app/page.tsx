import { AppShell } from "@/components/layout/app-shell"
import { KpiCard } from "@/components/dashboard/kpi-card"
import { RentChart } from "@/components/dashboard/rent-chart"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { LeaseExpirations } from "@/components/dashboard/lease-expirations"
import { OpenMaintenance } from "@/components/dashboard/open-maintenance"
import { DollarSign, TrendingUp, AlertCircle, Building2 } from "lucide-react"
import { getDashboardData } from "@/lib/data/dashboard"
import { getUnreadCount } from "@/lib/data/inbox"
import { formatMoney } from "@/lib/format"
import { getT } from "@/lib/i18n/server"

export default async function DashboardPage() {
  const t = await getT()
  const [dashboard, unreadCount] = await Promise.all([
    getDashboardData(),
    getUnreadCount(),
  ])
  const {
    currentOwner,
    properties,
    totalUnits,
    occupiedUnits,
    occupancyRate,
    totalMonthlyRent,
    collectedThisMonth,
    outstandingThisMonth,
    rentChart,
    expiringLeases,
    openMaintenanceDetailed,
    recentActivity,
  } = dashboard

  const greetingName =
    currentOwner?.full_name?.split(" ")[0] ?? t("dashboard.fallback_name")
  const pctCollected = totalMonthlyRent
    ? Math.round((collectedThisMonth / totalMonthlyRent) * 100)
    : 0

  const topbarOwner = currentOwner
    ? {
        full_name: currentOwner.full_name,
        role: currentOwner.role,
        email: currentOwner.email ?? null,
      }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <div className="p-6 space-y-6 max-w-[1600px]">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("dashboard.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("dashboard.greeting", { name: greetingName })}
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title={t("dashboard.kpi.monthly_rent")}
            value={formatMoney(totalMonthlyRent)}
            subtitle={t("dashboard.kpi.monthly_rent_sub", { count: properties.length })}
            icon={DollarSign}
            iconColor="bg-primary/10"
          />
          <KpiCard
            title={t("dashboard.kpi.collected")}
            value={formatMoney(collectedThisMonth)}
            subtitle={t("dashboard.kpi.collected_sub", { pct: pctCollected })}
            icon={TrendingUp}
            iconColor="bg-success/10"
            trend={{
              value: t("dashboard.kpi.collected_trend", {
                amount: formatMoney(totalMonthlyRent - collectedThisMonth),
              }),
              positive: false,
            }}
          />
          <KpiCard
            title={t("dashboard.kpi.outstanding")}
            value={formatMoney(outstandingThisMonth)}
            subtitle={t("dashboard.kpi.outstanding_sub")}
            icon={AlertCircle}
            iconColor="bg-destructive/10"
          />
          <KpiCard
            title={t("dashboard.kpi.occupancy")}
            value={`${occupancyRate}%`}
            subtitle={t("dashboard.kpi.occupancy_sub", {
              occupied: occupiedUnits,
              total: totalUnits,
            })}
            icon={Building2}
            iconColor="bg-primary/10"
          />
        </div>

        {/* Chart + Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <RentChart data={rentChart} />
          </div>
          <div>
            <ActivityFeed items={recentActivity} />
          </div>
        </div>

        {/* Leases + Maintenance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <LeaseExpirations leases={expiringLeases} />
          <OpenMaintenance items={openMaintenanceDetailed} />
        </div>
      </div>
    </AppShell>
  )
}
