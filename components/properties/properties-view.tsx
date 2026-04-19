"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Building2,
  MapPin,
  LayoutGrid,
  List,
  Plus,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import type { PropertyListItem } from "@/lib/data/properties"

// Map DB enum slugs to translation keys. Unknown values fall back to the raw slug.
const typeKeyMap: Record<string, TranslationKey> = {
  condo: "enum.property_type.condo",
  single_family: "enum.property_type.single_family",
  apartment: "enum.property_type.apartment",
  commercial: "enum.property_type.commercial",
  townhouse: "enum.property_type.townhouse",
}

export function PropertiesView({ properties }: { properties: PropertyListItem[] }) {
  const [view, setView] = useState<"grid" | "table">("grid")
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"

  const typeLabel = (slug: string) => {
    const key = typeKeyMap[slug]
    return key ? t(key) : slug
  }

  const countText =
    properties.length === 1
      ? t("properties.count.one")
      : t("properties.count.other", { count: properties.length })

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("properties.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{countText}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setView("grid")}
              className={cn(
                "p-2 transition-colors",
                view === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
              aria-label={t("properties.view.grid")}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView("table")}
              className={cn(
                "p-2 transition-colors",
                view === "table"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
              aria-label={t("properties.view.table")}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <Button size="sm" className="gap-2">
            <Plus className="w-4 h-4" /> {t("properties.add")}
          </Button>
        </div>
      </div>

      {properties.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-10 text-center">
          <Building2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-semibold text-foreground">{t("properties.empty.title")}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {t("properties.empty.body")}
          </p>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {properties.map((property) => {
            const location = [property.neighborhood, property.city, property.country]
              .filter(Boolean)
              .join(", ")
            return (
              <Link
                key={property.id}
                href={`/properties/${property.id}`}
                className="bg-card border border-border rounded-xl p-5 hover:border-primary/40 hover:shadow-md transition-all group block"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <span className="text-xs font-medium bg-secondary px-2 py-1 rounded-md text-muted-foreground">
                    {typeLabel(property.type)}
                  </span>
                </div>
                <div className="mb-4">
                  <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors text-balance">
                    {property.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 text-muted-foreground text-xs">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{location}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
                  <div>
                    <p className="text-xs text-muted-foreground">{t("properties.card.units")}</p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      {property.total_units}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{t("properties.card.occupancy")}</p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      {property.occupancy_rate}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{t("properties.card.rent")}</p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      {formatMoney(property.monthly_revenue, property.default_currency, localeTag)}
                    </p>
                  </div>
                </div>
                {/* Occupancy bar */}
                <div className="mt-3 h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${property.occupancy_rate}%` }}
                  />
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("properties.col.property")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("properties.col.location")}
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("properties.col.type")}
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("properties.col.units")}
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("properties.col.occupancy")}
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("properties.col.monthly_rent")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {properties.map((property) => {
                const location = [property.neighborhood, property.city]
                  .filter(Boolean)
                  .join(", ")
                return (
                  <tr key={property.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        href={`/properties/${property.id}`}
                        className="flex items-center gap-3 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                          {property.name}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{location}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {typeLabel(property.type)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {property.total_units}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${property.occupancy_rate}%` }}
                          />
                        </div>
                        <span className="font-medium w-10 text-right">
                          {property.occupancy_rate}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatMoney(property.monthly_revenue, property.default_currency, localeTag)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
