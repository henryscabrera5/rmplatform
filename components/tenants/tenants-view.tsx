"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  PaymentStatusBadge,
  LeaseStatusBadge,
  type PaymentStatus,
  type LeaseStatus,
} from "@/components/ui/status-badge"
import { Search, Plus } from "lucide-react"
import { formatDate } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TenantListItem } from "@/lib/data/tenants"

const ALL = "all"

export function TenantsView({ tenants }: { tenants: TenantListItem[] }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [search, setSearch] = useState("")
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | "all">(ALL)
  const [leaseFilter, setLeaseFilter] = useState<LeaseStatus | "all">(ALL)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return tenants.filter((tn) => {
      const fullName = `${tn.first_name} ${tn.last_name}`.toLowerCase()
      const matchSearch =
        fullName.includes(q) ||
        (tn.email ?? "").toLowerCase().includes(q) ||
        (tn.phone ?? "").toLowerCase().includes(q)
      const matchPayment = paymentFilter === ALL || tn.payment_status === paymentFilter
      const matchLease = leaseFilter === ALL || tn.lease_status === leaseFilter
      return matchSearch && matchPayment && matchLease
    })
  }, [tenants, search, paymentFilter, leaseFilter])

  const countText =
    tenants.length === 1
      ? t("tenants.count.one")
      : t("tenants.count.other", { count: tenants.length })

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("tenants.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{countText}</p>
        </div>
        <Button size="sm" className="gap-2">
          <Plus className="w-4 h-4" /> {t("tenants.add")}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={t("tenants.search_placeholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as PaymentStatus | "all")}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("tenants.filter.all_payments")}</option>
          <option value="paid">{t("enum.payment_status.paid")}</option>
          <option value="overdue">{t("enum.payment_status.overdue")}</option>
          <option value="partial">{t("enum.payment_status.partial")}</option>
          <option value="pending">{t("enum.payment_status.pending")}</option>
        </select>

        <select
          value={leaseFilter}
          onChange={(e) => setLeaseFilter(e.target.value as LeaseStatus | "all")}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("tenants.filter.all_leases")}</option>
          <option value="active">{t("enum.lease_status.active")}</option>
          <option value="expiring_soon">{t("enum.lease_status.expiring_soon")}</option>
          <option value="expired">{t("enum.lease_status.expired")}</option>
          <option value="terminated">{t("enum.lease_status.terminated")}</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("tenants.col.tenant")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("tenants.col.property_unit")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("tenants.col.contact")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("tenants.col.move_in")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("tenants.col.lease")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("tenants.col.payment")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  {tenants.length === 0
                    ? t("tenants.empty.none")
                    : t("tenants.empty.no_match")}
                </td>
              </tr>
            )}
            {filtered.map((tenant) => {
              const initials = `${tenant.first_name[0] ?? ""}${
                tenant.last_name[0] ?? ""
              }`.toUpperCase()
              return (
                <tr key={tenant.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      href={`/tenants/${tenant.id}`}
                      className="flex items-center gap-3 group"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                        {initials}
                      </div>
                      <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                        {tenant.first_name} {tenant.last_name}
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="block">{tenant.property_name ?? t("common.dash")}</span>
                    {tenant.unit_number && (
                      <span className="text-xs">
                        {t("common.unit_prefix")} {tenant.unit_number}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="block text-foreground">
                      {tenant.email ?? t("common.dash")}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {tenant.phone ?? ""}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {tenant.move_in_date
                      ? formatDate(tenant.move_in_date, localeTag)
                      : t("common.dash")}
                  </td>
                  <td className="px-4 py-3">
                    {tenant.lease_status ? (
                      <LeaseStatusBadge status={tenant.lease_status} />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {t("tenants.no_lease")}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {tenant.payment_status ? (
                      <PaymentStatusBadge status={tenant.payment_status} />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {t("common.dash")}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border bg-secondary/20 text-xs text-muted-foreground">
            {t("tenants.showing", { shown: filtered.length, total: tenants.length })}
          </div>
        )}
      </div>
    </div>
  )
}
