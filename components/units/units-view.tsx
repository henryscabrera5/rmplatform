"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { UnitStatusBadge, type UnitStatus } from "@/components/ui/status-badge"
import { Search, Plus } from "lucide-react"
import { formatMoney } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { UnitListItem } from "@/lib/data/units"

const ALL = "all"

export function UnitsView({ units }: { units: UnitListItem[] }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<UnitStatus | "all">(ALL)
  const [propertyFilter, setPropertyFilter] = useState<string>(ALL)

  const uniqueProperties = useMemo(() => {
    const map = new Map<string, string>()
    units.forEach((u) => map.set(u.property_id, u.property_name))
    return Array.from(map.entries())
  }, [units])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return units.filter((u) => {
      const matchSearch = !q || u.unit_number.toLowerCase().includes(q)
      const matchStatus = statusFilter === ALL || u.status === statusFilter
      const matchProp = propertyFilter === ALL || u.property_id === propertyFilter
      return matchSearch && matchStatus && matchProp
    })
  }, [units, search, statusFilter, propertyFilter])

  const occupied = units.filter((u) => u.status === "occupied").length
  const vacant = units.filter((u) => u.status === "vacant").length
  const inMaintenance = units.filter((u) => u.status === "maintenance").length

  const countText =
    units.length === 1 ? t("units.count.one") : t("units.count.other", { count: units.length })

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("units.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{countText}</p>
        </div>
        <Button size="sm" className="gap-2">
          <Plus className="w-4 h-4" /> {t("units.add")}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: t("units.stats.occupied"), count: occupied, color: "text-success" },
          { label: t("units.stats.vacant"), count: vacant, color: "text-muted-foreground" },
          { label: t("units.stats.maintenance"), count: inMaintenance, color: "text-warning-foreground" },
        ].map(({ label, count, color }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${color}`}>{count}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={t("units.search_placeholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={propertyFilter}
          onChange={(e) => setPropertyFilter(e.target.value)}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("units.filter.all_properties")}</option>
          {uniqueProperties.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as UnitStatus | "all")}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("units.filter.all_statuses")}</option>
          <option value="occupied">{t("enum.unit_status.occupied")}</option>
          <option value="vacant">{t("enum.unit_status.vacant")}</option>
          <option value="maintenance">{t("enum.unit_status.maintenance")}</option>
        </select>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("units.col.unit")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("units.col.property")}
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
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  {t("units.empty")}
                </td>
              </tr>
            )}
            {filtered.map((unit) => (
              <tr key={unit.id} className="hover:bg-secondary/40 transition-colors">
                <td className="px-4 py-3 font-medium text-foreground">
                  {t("common.unit_prefix")} {unit.unit_number}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/properties/${unit.property_id}`}
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    {unit.property_name}
                  </Link>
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
                    t("common.dash")
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {t("units.bed_bath_value", {
                    bed: unit.bedrooms ?? t("common.dash"),
                    bath: unit.bathrooms ?? t("common.dash"),
                  })}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {unit.sqft ? unit.sqft.toLocaleString(localeTag) : t("common.dash")}
                </td>
                <td className="px-4 py-3 text-right font-semibold">
                  {unit.rent ? formatMoney(unit.rent, unit.currency, localeTag) : t("common.dash")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border bg-secondary/20 text-xs text-muted-foreground">
            {t("units.showing", { shown: filtered.length, total: units.length })}
          </div>
        )}
      </div>
    </div>
  )
}
