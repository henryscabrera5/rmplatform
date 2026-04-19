"use client";

import type { RentChartPoint } from "@/lib/data/dashboard";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useMemo } from "react";
import { useLocale, useT } from "@/lib/i18n/LocaleProvider";

function formatY(value: number) {
  return `$${(value / 1000).toFixed(0)}k`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg p-3 shadow-lg text-sm">
      <p className="font-medium text-foreground mb-2">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-muted-foreground">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="capitalize">{entry.name}:</span>
          <span className="font-medium text-foreground">${entry.value.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

export function RentChart({ data }: { data: RentChartPoint[] }) {
  const t = useT();
  const locale = useLocale();
  const chartData = useMemo(() => {
    const localeTag = locale === "es" ? "es-NI" : "en-US";
    const fmt = new Intl.DateTimeFormat(localeTag, { month: "short" });
    return data.map((d) => {
      const [y, m] = d.monthIso.split("-").map(Number);
      return {
        month: fmt.format(new Date(y, m - 1, 1)),
        expected: d.expected,
        collected: d.collected,
      };
    });
  }, [data, locale]);
  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-foreground">{t("widget.rent_chart.title")}</h2>
        <p className="text-xs text-muted-foreground mt-0.5">{t("widget.rent_chart.subtitle")}</p>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="gradExpected" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-muted-foreground)" stopOpacity={0.15} />
              <stop offset="95%" stopColor="var(--color-muted-foreground)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradCollected" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.2} />
              <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={formatY} tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: "12px", color: "var(--color-muted-foreground)", paddingTop: "12px" }}
          />
          <Area type="monotone" dataKey="expected" name={t("widget.rent_chart.expected")} stroke="var(--color-muted-foreground)" strokeWidth={1.5} fill="url(#gradExpected)" strokeDasharray="4 3" />
          <Area type="monotone" dataKey="collected" name={t("widget.rent_chart.collected")} stroke="var(--color-primary)" strokeWidth={2} fill="url(#gradCollected)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
