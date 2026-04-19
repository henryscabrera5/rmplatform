"use client";

import Link from "next/link";
import type { DashboardLeaseExpiration } from "@/lib/data/dashboard";
import { CalendarDays, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/LocaleProvider";

function daysUntil(dateStr: string) {
  const today = new Date();
  const target = new Date(dateStr);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function LeaseExpirations({ leases }: { leases: DashboardLeaseExpiration[] }) {
  const t = useT();
  const locale = useLocale();
  const localeTag = locale === "es" ? "es-NI" : "en-US";

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-foreground">{t("widget.leases.title")}</h2>
        <Link href="/leases" className="text-xs text-primary hover:underline flex items-center gap-1">
          {t("widget.view_all")} <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      {leases.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("widget.leases.empty")}</p>
      ) : (
        <div className="space-y-3">
          {leases.map((lease) => {
            const days = daysUntil(lease.end_date);
            return (
              <div key={lease.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-4 h-4 text-warning-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {lease.tenant_name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {lease.property_name} · {t("common.unit_prefix")} {lease.unit_number}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className={cn("text-xs font-semibold", days <= 14 ? "text-destructive" : "text-warning-foreground")}>
                    {days > 0 ? t("widget.leases.days_left", { days }) : t("widget.leases.expired")}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(lease.end_date, localeTag)}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
