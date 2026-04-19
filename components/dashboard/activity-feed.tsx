"use client";

import type { DashboardActivity } from "@/lib/data/dashboard";
import { DollarSign, Wrench, FileText, AlertCircle, User, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatMoney } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/LocaleProvider";
import type { TranslateFn } from "@/lib/i18n/translator";

const iconMap = {
  dollar: DollarSign,
  wrench: Wrench,
  file: FileText,
  alert: AlertCircle,
  user: User,
  check: CheckCircle,
} as const;

const iconColorMap = {
  dollar: "bg-success/10 text-success",
  wrench: "bg-warning/10 text-warning-foreground",
  file: "bg-primary/10 text-primary",
  alert: "bg-destructive/10 text-destructive",
  user: "bg-primary/10 text-primary",
  check: "bg-success/10 text-success",
} as const;

function buildMessage(item: DashboardActivity, t: TranslateFn, localeTag: string): string {
  if (item.kind === "payment") {
    const tenant = item.payment.tenant_name ?? t("widget.activity.tenant_fallback");
    const amount = formatMoney(item.payment.amount, item.payment.currency, localeTag);
    const keyMap = {
      paid: "widget.activity.payment.paid",
      overdue: "widget.activity.payment.overdue",
      partial: "widget.activity.payment.partial",
      pending: "widget.activity.payment.pending",
    } as const;
    return t(keyMap[item.payment.status], { tenant, amount });
  }
  const property = item.maintenance.property_name ?? t("widget.activity.property_fallback");
  const keyMap = {
    open: "widget.activity.maintenance.open",
    in_progress: "widget.activity.maintenance.in_progress",
    closed: "widget.activity.maintenance.closed",
  } as const;
  return t(keyMap[item.maintenance.status], { title: item.maintenance.title, property });
}

export function ActivityFeed({ items }: { items: DashboardActivity[] }) {
  const t = useT();
  const locale = useLocale();
  const localeTag = locale === "es" ? "es-NI" : "en-US";

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <h2 className="text-base font-semibold text-foreground mb-4">{t("widget.activity.title")}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("widget.activity.empty")}</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const Icon = iconMap[item.icon];
            const colorClass = iconColorMap[item.icon];
            const message = buildMessage(item, t, localeTag);
            return (
              <div key={item.id} className="flex items-start gap-3">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5", colorClass)}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground leading-snug">{message}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDate(item.timestamp, localeTag)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
