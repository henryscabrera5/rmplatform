"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  PriorityBadge,
  MaintenanceStatusBadge,
} from "@/components/ui/status-badge"
import { Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDate } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import type { MaintenanceItem } from "@/lib/data/maintenance"
import type { Enums } from "@/lib/database.types"

type MaintenanceStatus = Enums<"maintenance_status">

const COLUMNS: { id: MaintenanceStatus; labelKey: TranslationKey; color: string }[] = [
  { id: "open", labelKey: "maintenance.col.open", color: "border-t-warning" },
  { id: "in_progress", labelKey: "maintenance.col.in_progress", color: "border-t-primary" },
  { id: "closed", labelKey: "maintenance.col.closed", color: "border-t-success" },
]

function MaintenanceCard({ req, localeTag }: { req: MaintenanceItem; localeTag: string }) {
  const t = useT()
  return (
    <div className="bg-card border border-border rounded-lg p-3.5 space-y-2.5 hover:border-primary/40 hover:shadow-sm transition-all cursor-default">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-foreground leading-snug">{req.title}</p>
        <PriorityBadge priority={req.priority} />
      </div>
      <div className="text-xs text-muted-foreground space-y-1">
        <p>
          {req.property_name}
          {req.unit_number ? ` · ${t("common.unit_prefix")} ${req.unit_number}` : ""}
        </p>
        {req.tenant_name && (
          <p>{t("maintenance.card.reported_by", { name: req.tenant_name })}</p>
        )}
        {req.assigned_to && (
          <p className="text-primary/80">
            {t("maintenance.card.assigned_to", { name: req.assigned_to })}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between pt-1 border-t border-border">
        <span className="text-xs text-muted-foreground">
          {formatDate(req.created_at, localeTag)}
        </span>
        <MaintenanceStatusBadge status={req.status} />
      </div>
    </div>
  )
}

export function MaintenanceView({ requests }: { requests: MaintenanceItem[] }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [propertyFilter, setPropertyFilter] = useState<string>("all")

  const uniqueProperties = useMemo(() => {
    const map = new Map<string, string>()
    requests.forEach((r) => map.set(r.property_id, r.property_name))
    return Array.from(map.entries())
  }, [requests])

  const filtered = useMemo(
    () =>
      propertyFilter === "all"
        ? requests
        : requests.filter((r) => r.property_id === propertyFilter),
    [requests, propertyFilter],
  )

  const openCount = requests.filter((r) => r.status !== "closed").length

  const countText =
    openCount === 1
      ? t("maintenance.count.one")
      : t("maintenance.count.other", { count: openCount })

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("maintenance.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{countText}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">{t("maintenance.filter.all_properties")}</option>
            {uniqueProperties.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <Button size="sm" className="gap-2">
            <Plus className="w-4 h-4" /> {t("maintenance.new")}
          </Button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COLUMNS.map((col) => {
          const items = filtered.filter((r) => r.status === col.id)
          return (
            <div key={col.id} className="flex flex-col">
              <div
                className={cn(
                  "bg-card border border-border rounded-xl border-t-4 p-4",
                  col.color,
                )}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {t(col.labelKey)}
                    </h3>
                    <span className="w-5 h-5 rounded-full bg-secondary flex items-center justify-center text-xs font-medium text-muted-foreground">
                      {items.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {items.length === 0 && (
                    <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg">
                      {t("maintenance.empty_column")}
                    </div>
                  )}
                  {items.map((req) => (
                    <MaintenanceCard key={req.id} req={req} localeTag={localeTag} />
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
