"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus, Download } from "lucide-react"
import { formatDate, formatMoney } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import type { ExpenseListItem } from "@/lib/data/expenses"
import type { Enums } from "@/lib/database.types"

type ExpenseCategory = Enums<"expense_category">

const ALL = "all"

const categoryKeyMap: Record<ExpenseCategory, TranslationKey> = {
  maintenance: "enum.expense_category.maintenance",
  utilities: "enum.expense_category.utilities",
  insurance: "enum.expense_category.insurance",
  taxes: "enum.expense_category.taxes",
  management: "enum.expense_category.management",
  landscaping: "enum.expense_category.landscaping",
  other: "enum.expense_category.other",
}

const categoryColors: Record<ExpenseCategory, string> = {
  maintenance: "bg-warning/10 text-warning-foreground",
  utilities: "bg-primary/10 text-primary",
  insurance: "bg-success/10 text-success",
  taxes: "bg-destructive/10 text-destructive",
  management: "bg-muted text-muted-foreground",
  landscaping: "bg-success/10 text-success",
  other: "bg-muted text-muted-foreground",
}

export function ExpensesView({ expenses }: { expenses: ExpenseListItem[] }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [propertyFilter, setPropertyFilter] = useState<string>(ALL)
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">(ALL)

  const uniqueProperties = useMemo(() => {
    const map = new Map<string, string>()
    expenses.forEach((e) => map.set(e.property_id, e.property_name))
    return Array.from(map.entries())
  }, [expenses])

  const uniqueCategories = useMemo(() => {
    const set = new Set<ExpenseCategory>()
    expenses.forEach((e) => set.add(e.category))
    return Array.from(set)
  }, [expenses])

  const filtered = useMemo(
    () =>
      expenses.filter((e) => {
        const matchProp = propertyFilter === ALL || e.property_id === propertyFilter
        const matchCat = categoryFilter === ALL || e.category === categoryFilter
        return matchProp && matchCat
      }),
    [expenses, propertyFilter, categoryFilter],
  )

  const total = filtered.reduce((a, e) => a + e.amount, 0)
  const viewCurrency = filtered[0]?.currency ?? "USD"
  const totalFormatted = formatMoney(total, viewCurrency, localeTag)

  const categoryLabel = (cat: ExpenseCategory) => t(categoryKeyMap[cat])

  // Top 4 categories for the summary row
  const topCategories = useMemo(() => {
    const totals = new Map<ExpenseCategory, number>()
    filtered.forEach((e) =>
      totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount),
    )
    return Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
  }, [filtered])

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("expenses.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("expenses.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-2">
            <Download className="w-4 h-4" /> {t("expenses.export")}
          </Button>
          <Button size="sm" className="gap-2">
            <Plus className="w-4 h-4" /> {t("expenses.add")}
          </Button>
        </div>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {topCategories.map(([cat, subtotal]) => (
          <div key={cat} className="bg-card border border-border rounded-xl p-4">
            <p className="text-xs text-muted-foreground">{categoryLabel(cat)}</p>
            <p className="text-xl font-semibold text-foreground mt-1">
              {formatMoney(subtotal, viewCurrency, localeTag)}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={propertyFilter}
          onChange={(e) => setPropertyFilter(e.target.value)}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("expenses.filter.all_properties")}</option>
          {uniqueProperties.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | "all")}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("expenses.filter.all_categories")}</option>
          {uniqueCategories.map((cat) => (
            <option key={cat} value={cat}>
              {categoryLabel(cat)}
            </option>
          ))}
        </select>
        <div className="ml-auto text-sm text-muted-foreground font-medium">
          {t("expenses.total_label")}{" "}
          <span className="text-foreground">{totalFormatted}</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("expenses.col.description")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("expenses.col.property")}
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
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  {t("expenses.empty")}
                </td>
              </tr>
            )}
            {filtered.map((expense) => {
              const colorClass = categoryColors[expense.category]
              return (
                <tr key={expense.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {expense.description ?? t("common.dash")}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {expense.property_name}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium ${colorClass}`}
                    >
                      {categoryLabel(expense.category)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {expense.vendor ?? t("common.dash")}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(expense.date, localeTag)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {formatMoney(expense.amount, expense.currency, localeTag)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border bg-secondary/20 text-xs text-muted-foreground">
            {t("expenses.showing", {
              shown: filtered.length,
              total: expenses.length,
              total_amount: totalFormatted,
            })}
          </div>
        )}
      </div>
    </div>
  )
}
