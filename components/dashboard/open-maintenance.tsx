"use client";

import Link from "next/link";
import type { DashboardMaintenanceItem } from "@/lib/data/dashboard";
import { Wrench, ArrowRight } from "lucide-react";
import { PriorityBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/LocaleProvider";

export function OpenMaintenance({ items }: { items: DashboardMaintenanceItem[] }) {
  const t = useT();
  const locale = useLocale();
  const localeTag = locale === "es" ? "es-NI" : "en-US";

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-foreground">{t("widget.maintenance.title")}</h2>
        <Link href="/maintenance" className="text-xs text-primary hover:underline flex items-center gap-1">
          {t("widget.view_all")} <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("widget.maintenance.empty")}</p>
      ) : (
        <div className="space-y-3">
          {items.map((req) => (
            <div key={req.id} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5">
                <Wrench className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{req.title}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {req.property_name}
                  {req.unit_number ? ` · ${t("common.unit_prefix")} ${req.unit_number}` : ""}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {formatDate(req.created_at, localeTag)}
                </p>
              </div>
              <div className="shrink-0">
                <PriorityBadge priority={req.priority} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
