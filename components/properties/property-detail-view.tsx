"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  UnitStatusBadge,
  PriorityBadge,
  PaymentStatusBadge,
  MaintenanceStatusBadge,
} from "@/components/ui/status-badge"
import {
  MapPin,
  Building2,
  Calendar,
  ChevronLeft,
  DollarSign,
  Users,
  Wrench,
  FileText,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDate, formatMoney } from "@/lib/format"
import { formatFileSize } from "@/lib/documents-shared"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import type { PropertyDetail } from "@/lib/data/property-detail"
import type { Enums } from "@/lib/database.types"

type TabId = "units" | "tenants" | "finances" | "maintenance" | "documents"

const TABS: { id: TabId; labelKey: TranslationKey }[] = [
  { id: "units", labelKey: "property_detail.tab.units" },
  { id: "tenants", labelKey: "property_detail.tab.tenants" },
  { id: "finances", labelKey: "property_detail.tab.finances" },
  { id: "maintenance", labelKey: "property_detail.tab.maintenance" },
  { id: "documents", labelKey: "property_detail.tab.documents" },
]

const expenseCategoryKeyMap: Record<Enums<"expense_category">, TranslationKey> = {
  maintenance: "enum.expense_category.maintenance",
  utilities: "enum.expense_category.utilities",
  insurance: "enum.expense_category.insurance",
  taxes: "enum.expense_category.taxes",
  management: "enum.expense_category.management",
  landscaping: "enum.expense_category.landscaping",
  other: "enum.expense_category.other",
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

export function PropertyDetailView({ property }: { property: PropertyDetail }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [activeTab, setActiveTab] = useState<TabId>("units")
  const currency = property.default_currency

  const addressParts = [
    property.address_line,
    property.neighborhood,
    property.city,
    property.country,
  ].filter(Boolean)

  const dash = t("common.dash")
  const unitPrefix = t("common.unit_prefix")

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      {/* Back */}
      <Link
        href="/properties"
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
      >
        <ChevronLeft className="w-4 h-4" /> {t("property_detail.back")}
      </Link>

      {/* Header */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">
                {property.name}
              </h1>
              <div className="flex items-center gap-1.5 mt-1 text-sm text-muted-foreground">
                <MapPin className="w-3.5 h-3.5" />
                {addressParts.join(", ")}
              </div>
              {property.year_built && (
                <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                  <Calendar className="w-3 h-3" />{" "}
                  {t("property_detail.built_in", { year: property.year_built })}
                </div>
              )}
            </div>
          </div>
          <Button size="sm" variant="outline">
            {t("property_detail.edit")}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-border">
          {[
            {
              label: t("property_detail.stats.total_units"),
              value: property.total_units.toString(),
              icon: Building2,
            },
            {
              label: t("property_detail.stats.occupied"),
              value: t("property_detail.stats.occupied_value", {
                count: property.occupied_units,
                pct: property.occupancy_rate,
              }),
              icon: Users,
            },
            {
              label: t("property_detail.stats.monthly_rent"),
              value: formatMoney(property.monthly_revenue, currency, localeTag),
              icon: DollarSign,
            },
            {
              label: t("property_detail.stats.open_requests"),
              value: property.open_requests.toString(),
              icon: Wrench,
            },
          ].map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                  <Icon className="w-4 h-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-sm font-semibold text-foreground">
                    {stat.value}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border flex gap-0 overflow-x-auto">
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

      {/* Units */}
      {activeTab === "units" && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("units.col.unit")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("units.col.status")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("units.col.tenant")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("units.col.bed_bath")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("units.col.sqm")}
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("units.col.rent")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {property.units.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-muted-foreground text-sm"
                  >
                    {t("property_detail.units.empty")}
                  </td>
                </tr>
              )}
              {property.units.map((unit) => (
                <tr key={unit.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3 font-medium">
                    {unitPrefix} {unit.unit_number}
                  </td>
                  <td className="px-4 py-3">
                    <UnitStatusBadge status={unit.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {unit.tenant_id ? (
                      <Link
                        href={`/tenants/${unit.tenant_id}`}
                        className="text-foreground hover:text-primary transition-colors"
                      >
                        {unit.tenant_name}
                      </Link>
                    ) : (
                      dash
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {t("units.bed_bath_value", {
                      bed: unit.bedrooms ?? dash,
                      bath: unit.bathrooms ?? dash,
                    })}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {unit.sqft ? unit.sqft.toLocaleString(localeTag) : dash}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {unit.rent ? formatMoney(unit.rent, unit.currency, localeTag) : dash}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tenants */}
      {activeTab === "tenants" && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("tenants.col.tenant")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("property_detail.col.unit")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("tenants.col.contact")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("tenants.col.move_in")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {property.tenants.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-muted-foreground text-sm"
                  >
                    {t("property_detail.tenants.empty")}
                  </td>
                </tr>
              )}
              {property.tenants.map((tn) => (
                <tr key={tn.tenant_id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      href={`/tenants/${tn.tenant_id}`}
                      className="font-medium text-foreground hover:text-primary transition-colors"
                    >
                      {tn.tenant_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {unitPrefix} {tn.unit_number}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {tn.email ?? tn.phone ?? dash}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {tn.move_in ? formatDate(tn.move_in, localeTag) : dash}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Finances */}
      {activeTab === "finances" && (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-border bg-secondary/30">
              <h3 className="text-sm font-medium text-foreground">
                {t("property_detail.finance.payments_heading")}
              </h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/20">
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t("payments.col.tenant")}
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
                    {t("payments.col.status")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {property.payments.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-muted-foreground text-sm"
                    >
                      {t("property_detail.payments.empty")}
                    </td>
                  </tr>
                )}
                {property.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="px-4 py-3 font-medium">{p.tenant_name}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(p.due_date, localeTag)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {p.paid_date ? formatDate(p.paid_date, localeTag) : dash}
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

          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-border bg-secondary/30">
              <h3 className="text-sm font-medium text-foreground">
                {t("property_detail.finance.expenses_heading")}
              </h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/20">
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t("expenses.col.description")}
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t("expenses.col.category")}
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t("expenses.col.vendor")}
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t("expenses.col.date")}
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t("expenses.col.amount")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {property.expenses.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-muted-foreground text-sm"
                    >
                      {t("property_detail.expenses.empty")}
                    </td>
                  </tr>
                )}
                {property.expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="px-4 py-3 font-medium">{exp.description ?? dash}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {t(expenseCategoryKeyMap[exp.category])}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {exp.vendor ?? dash}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(exp.date, localeTag)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatMoney(exp.amount, exp.currency, localeTag)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                  {t("property_detail.col.unit")}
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
              {property.maintenance.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted-foreground text-sm"
                  >
                    {t("property_detail.maintenance.empty")}
                  </td>
                </tr>
              )}
              {property.maintenance.map((m) => (
                <tr key={m.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3 font-medium">{m.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {m.unit_number ? `${unitPrefix} ${m.unit_number}` : dash}
                  </td>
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
              {property.documents.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-muted-foreground text-sm"
                  >
                    {t("property_detail.documents.empty")}
                  </td>
                </tr>
              )}
              {property.documents.map((doc) => (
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
