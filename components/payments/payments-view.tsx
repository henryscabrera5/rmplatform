"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  PaymentStatusBadge,
  type PaymentStatus,
} from "@/components/ui/status-badge"
import { Search, Download } from "lucide-react"
import { formatDate, formatMoney } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import type { PaymentListItem } from "@/lib/data/payments"
import type { ActiveLeaseOption } from "@/lib/data/active-leases"
import { LogPaymentDialog } from "@/components/payments/log-payment-dialog"

const ALL = "all"

const methodKeyMap: Record<string, TranslationKey> = {
  bank_transfer: "enum.payment_method.bank_transfer",
  check: "enum.payment_method.check",
  cash: "enum.payment_method.cash",
  online: "enum.payment_method.online",
  other: "enum.payment_method.other",
}

export function PaymentsView({
  payments,
  activeLeases,
}: {
  payments: PaymentListItem[]
  activeLeases: ActiveLeaseOption[]
}) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "all">(ALL)
  const [propertyFilter, setPropertyFilter] = useState<string>(ALL)

  const uniqueProperties = useMemo(() => {
    const map = new Map<string, string>()
    payments.forEach((p) => map.set(p.property_id, p.property_name))
    return Array.from(map.entries())
  }, [payments])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return payments.filter((p) => {
      const matchSearch = !q || p.tenant_name.toLowerCase().includes(q)
      const matchStatus = statusFilter === ALL || p.status === statusFilter
      const matchProp = propertyFilter === ALL || p.property_id === propertyFilter
      return matchSearch && matchStatus && matchProp
    })
  }, [payments, search, statusFilter, propertyFilter])

  const totalInView = filtered.reduce((a, p) => a + p.amount, 0)
  const totalCollected = filtered
    .filter((p) => p.status === "paid")
    .reduce((a, p) => a + p.amount, 0)
  const totalOutstanding = filtered
    .filter((p) => p.status === "overdue" || p.status === "partial" || p.status === "pending")
    .reduce((a, p) => a + p.amount, 0)

  // Use the currency of the first row in view; fall back to USD.
  const viewCurrency = filtered[0]?.currency ?? "USD"

  const methodLabel = (method: string | null) => {
    if (!method) return t("common.dash")
    const key = methodKeyMap[method]
    return key ? t(key) : method
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("payments.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("payments.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-2">
            <Download className="w-4 h-4" /> {t("payments.export")}
          </Button>
          <LogPaymentDialog leases={activeLeases} />
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: t("payments.summary.total"),
            value: formatMoney(totalInView, viewCurrency, localeTag),
            color: "bg-card",
          },
          {
            label: t("payments.summary.collected"),
            value: formatMoney(totalCollected, viewCurrency, localeTag),
            color: "bg-success/5 border-success/20",
          },
          {
            label: t("payments.summary.outstanding"),
            value: formatMoney(totalOutstanding, viewCurrency, localeTag),
            color: "bg-destructive/5 border-destructive/20",
          },
          {
            label: t("payments.summary.transactions"),
            value: filtered.length.toString(),
            color: "bg-card",
          },
        ].map(({ label, value, color }) => (
          <div key={label} className={`border border-border rounded-xl p-4 ${color}`}>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-semibold text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={t("payments.search_placeholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | "all")}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("payments.filter.all_statuses")}</option>
          <option value="paid">{t("enum.payment_status.paid")}</option>
          <option value="overdue">{t("enum.payment_status.overdue")}</option>
          <option value="partial">{t("enum.payment_status.partial")}</option>
          <option value="pending">{t("enum.payment_status.pending")}</option>
        </select>
        <select
          value={propertyFilter}
          onChange={(e) => setPropertyFilter(e.target.value)}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("payments.filter.all_properties")}</option>
          {uniqueProperties.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.tenant")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.property")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.unit")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.due")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.paid_date")}
              </th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.amount")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.method")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("payments.col.status")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                  {t("payments.empty")}
                </td>
              </tr>
            )}
            {filtered.map((payment) => (
              <tr key={payment.id} className="hover:bg-secondary/40 transition-colors">
                <td className="px-4 py-3 font-medium text-foreground">
                  {payment.tenant_name}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{payment.property_name}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {t("common.unit_prefix")} {payment.unit_number}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatDate(payment.due_date, localeTag)}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {payment.paid_date
                    ? formatDate(payment.paid_date, localeTag)
                    : t("common.dash")}
                </td>
                <td className="px-4 py-3 text-right font-semibold">
                  {formatMoney(payment.amount, payment.currency, localeTag)}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {methodLabel(payment.method)}
                </td>
                <td className="px-4 py-3">
                  <PaymentStatusBadge status={payment.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border bg-secondary/20 text-xs text-muted-foreground">
            {t("payments.showing", { shown: filtered.length, total: payments.length })}
          </div>
        )}
      </div>
    </div>
  )
}
