"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LeaseStatusBadge, type LeaseStatus } from "@/components/ui/status-badge"
import { Plus } from "lucide-react"
import { formatDate, formatMoney } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { LeaseListItem } from "@/lib/data/leases"

const ALL = "all"

function daysUntil(dateStr: string) {
  const today = new Date()
  const target = new Date(dateStr)
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function LeasesView({ leases }: { leases: LeaseListItem[] }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [statusFilter, setStatusFilter] = useState<LeaseStatus | "all">(ALL)

  const filtered = useMemo(
    () =>
      leases.filter((l) => statusFilter === ALL || l.status === statusFilter),
    [leases, statusFilter],
  )

  const countText =
    leases.length === 1
      ? t("leases.count.one")
      : t("leases.count.other", { count: leases.length })

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("leases.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{countText}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as LeaseStatus | "all")}
            className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value={ALL}>{t("leases.filter.all")}</option>
            <option value="active">{t("enum.lease_status.active")}</option>
            <option value="expiring_soon">{t("enum.lease_status.expiring_soon")}</option>
            <option value="expired">{t("enum.lease_status.expired")}</option>
            <option value="terminated">{t("enum.lease_status.terminated")}</option>
          </select>
          <Button size="sm" className="gap-2">
            <Plus className="w-4 h-4" /> {t("leases.new")}
          </Button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.tenant")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.property_unit")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.start")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.end")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.days_left")}
              </th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.monthly_rent")}
              </th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.deposit")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("leases.col.status")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                  {leases.length === 0
                    ? t("leases.empty.none")
                    : t("leases.empty.no_match")}
                </td>
              </tr>
            )}
            {filtered.map((lease) => {
              const days = daysUntil(lease.end_date)
              return (
                <tr key={lease.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      href={`/tenants/${lease.tenant_id}`}
                      className="font-medium text-foreground hover:text-primary transition-colors"
                    >
                      {lease.tenant_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block text-muted-foreground">{lease.property_name}</span>
                    <span className="text-xs text-muted-foreground/60">
                      {t("common.unit_prefix")} {lease.unit_number}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(lease.start_date, localeTag)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(lease.end_date, localeTag)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        days <= 0
                          ? "font-semibold text-destructive"
                          : days <= 30
                            ? "font-semibold text-warning-foreground"
                            : "text-muted-foreground"
                      }
                    >
                      {days > 0 ? t("leases.days_value", { days }) : t("leases.expired")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {formatMoney(lease.monthly_rent, lease.currency, localeTag)}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {formatMoney(lease.security_deposit, lease.currency, localeTag)}
                  </td>
                  <td className="px-4 py-3">
                    <LeaseStatusBadge status={lease.status} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="px-4 py-3 border-t border-border bg-secondary/20 text-xs text-muted-foreground">
          {t("leases.showing", { shown: filtered.length, total: leases.length })}
        </div>
      </div>
    </div>
  )
}
