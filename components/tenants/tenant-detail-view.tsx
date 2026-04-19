"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  PaymentStatusBadge,
  LeaseStatusBadge,
  MaintenanceStatusBadge,
  PriorityBadge,
} from "@/components/ui/status-badge"
import {
  ChevronLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  FileText,
  DollarSign,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDate, formatMoney } from "@/lib/format"
import { formatFileSize } from "@/lib/documents-shared"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import type { TenantDetail } from "@/lib/data/tenant-detail"
import type { Enums } from "@/lib/database.types"

type TabId = "overview" | "payments" | "maintenance" | "documents"

const TABS: { id: TabId; labelKey: TranslationKey }[] = [
  { id: "overview", labelKey: "tenant_detail.tab.overview" },
  { id: "payments", labelKey: "tenant_detail.tab.payments" },
  { id: "maintenance", labelKey: "tenant_detail.tab.maintenance" },
  { id: "documents", labelKey: "tenant_detail.tab.documents" },
]

const methodKeyMap: Record<Enums<"payment_method">, TranslationKey> = {
  bank_transfer: "enum.payment_method.bank_transfer",
  check: "enum.payment_method.check",
  cash: "enum.payment_method.cash",
  online: "enum.payment_method.online",
  other: "enum.payment_method.other",
}

const documentTypeKeyMap: Record<Enums<"document_type">, TranslationKey> = {
  lease: "enum.document_type.lease",
  inspection: "enum.document_type.inspection",
  invoice: "enum.document_type.invoice",
  insurance: "enum.document_type.insurance",
  receipt: "enum.document_type.receipt",
  id: "enum.document_type.id",
  other: "enum.document_type.other",
}

export function TenantDetailView({ tenant }: { tenant: TenantDetail }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [activeTab, setActiveTab] = useState<TabId>("overview")
  const initials = `${tenant.first_name[0] ?? ""}${tenant.last_name[0] ?? ""}`

  const dash = t("common.dash")
  const unitPrefix = t("common.unit_prefix")

  const leaseRows: { label: string; value: ReactNode }[] = tenant.lease
    ? [
        {
          label: t("tenant_detail.lease.start"),
          value: formatDate(tenant.lease.start_date, localeTag),
        },
        {
          label: t("tenant_detail.lease.end"),
          value: formatDate(tenant.lease.end_date, localeTag),
        },
        {
          label: t("tenant_detail.lease.monthly_rent"),
          value: formatMoney(
            tenant.lease.monthly_rent,
            tenant.lease.currency,
            localeTag,
          ),
        },
        {
          label: t("tenant_detail.lease.deposit"),
          value: formatMoney(
            tenant.lease.security_deposit,
            tenant.lease.currency,
            localeTag,
          ),
        },
        {
          label: t("tenant_detail.lease.status"),
          value: <LeaseStatusBadge status={tenant.lease.status} />,
        },
      ]
    : []

  const unitRows: { label: string; value: ReactNode }[] = tenant.unit
    ? [
        {
          label: t("tenant_detail.unit.unit"),
          value: `${unitPrefix} ${tenant.unit.unit_number}`,
        },
        {
          label: t("tenant_detail.unit.bedrooms"),
          value: tenant.unit.bedrooms ?? dash,
        },
        {
          label: t("tenant_detail.unit.bathrooms"),
          value: tenant.unit.bathrooms ?? dash,
        },
        {
          label: t("tenant_detail.unit.sqm"),
          value: tenant.unit.sqft
            ? t("tenant_detail.unit.sqm_value", {
                value: tenant.unit.sqft.toLocaleString(localeTag),
              })
            : dash,
        },
        {
          label: t("tenant_detail.unit.rent"),
          value: tenant.unit.rent
            ? formatMoney(tenant.unit.rent, tenant.unit.currency, localeTag)
            : dash,
        },
      ]
    : []

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <Link
        href="/tenants"
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
      >
        <ChevronLeft className="w-4 h-4" /> {t("tenant_detail.back")}
      </Link>

      {/* Profile Header */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary shrink-0">
              {initials}
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">
                {tenant.first_name} {tenant.last_name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5">
                {tenant.email && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Mail className="w-3.5 h-3.5" /> {tenant.email}
                  </div>
                )}
                {tenant.phone && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Phone className="w-3.5 h-3.5" /> {tenant.phone}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3 mt-2">
                {tenant.lease_status && (
                  <LeaseStatusBadge status={tenant.lease_status} />
                )}
                {tenant.payment_status && (
                  <PaymentStatusBadge status={tenant.payment_status} />
                )}
              </div>
            </div>
          </div>
          <Button size="sm" variant="outline">
            {t("tenant_detail.edit")}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-border">
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <MapPin className="w-3 h-3" /> {t("tenant_detail.stats.property")}
            </p>
            <p className="text-sm font-medium text-foreground mt-1">
              {tenant.property ? (
                <Link
                  href={`/properties/${tenant.property.id}`}
                  className="hover:text-primary transition-colors"
                >
                  {tenant.property.name}
                </Link>
              ) : (
                dash
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t("tenant_detail.stats.unit")}
            </p>
            <p className="text-sm font-medium text-foreground mt-1">
              {tenant.unit ? `${unitPrefix} ${tenant.unit.unit_number}` : dash}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Calendar className="w-3 h-3" /> {t("tenant_detail.stats.move_in")}
            </p>
            <p className="text-sm font-medium text-foreground mt-1">
              {tenant.move_in ? formatDate(tenant.move_in, localeTag) : dash}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <DollarSign className="w-3 h-3" />{" "}
              {t("tenant_detail.stats.monthly_rent")}
            </p>
            <p className="text-sm font-medium text-foreground mt-1">
              {tenant.lease
                ? formatMoney(
                    tenant.lease.monthly_rent,
                    tenant.lease.currency,
                    localeTag,
                  )
                : dash}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border flex gap-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors",
              activeTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Lease Details */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              {t("tenant_detail.lease.heading")}
            </h2>
            {tenant.lease ? (
              <div className="space-y-3">
                {leaseRows.map(({ label, value }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium text-foreground">{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("tenant_detail.lease.none")}
              </p>
            )}
          </div>

          {/* Unit Details */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              {t("tenant_detail.unit.heading")}
            </h2>
            {tenant.unit ? (
              <div className="space-y-3">
                {unitRows.map(({ label, value }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium text-foreground">{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("tenant_detail.unit.none")}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Payments */}
      {activeTab === "payments" && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("payments.col.due")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("payments.col.paid_date")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("payments.col.method")}
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("payments.col.amount")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("payments.col.status")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tenant.payments.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted-foreground text-sm"
                  >
                    {t("tenant_detail.payments.empty")}
                  </td>
                </tr>
              )}
              {tenant.payments.map((p) => (
                <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(p.due_date, localeTag)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {p.paid_date ? formatDate(p.paid_date, localeTag) : dash}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {p.method ? t(methodKeyMap[p.method]) : dash}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatMoney(p.amount, p.currency, localeTag)}
                  </td>
                  <td className="px-4 py-3">
                    <PaymentStatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Maintenance */}
      {activeTab === "maintenance" && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("property_detail.col.request")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("property_detail.col.priority")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("property_detail.col.status")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("property_detail.col.date")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tenant.maintenance.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    {t("tenant_detail.maintenance.empty")}
                  </td>
                </tr>
              )}
              {tenant.maintenance.map((m) => (
                <tr key={m.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3 font-medium">{m.title}</td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={m.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <MaintenanceStatusBadge status={m.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(m.created_at, localeTag)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Documents */}
      {activeTab === "documents" && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("documents.col.name")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("documents.col.type")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("documents.col.uploaded")}
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("documents.col.size")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tenant.documents.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    {t("tenant_detail.documents.empty")}
                  </td>
                </tr>
              )}
              {tenant.documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3 font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    {doc.name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {t(documentTypeKeyMap[doc.type])}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(doc.uploaded_at, localeTag)}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {formatFileSize(doc.size_bytes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
