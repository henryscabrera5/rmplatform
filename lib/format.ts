// Money and date formatting helpers. Default to USD since that's how most
// Managua rentals are quoted, but accept NIO too.

export type Currency = "USD" | "NIO"

export function formatMoney(
  amount: number | null | undefined,
  currency: Currency = "USD",
  locale = "es-NI",
) {
  const n = Number(amount ?? 0)
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(n)
}

export function formatDate(
  value: string | Date | null | undefined,
  locale = "es-NI",
) {
  if (!value) return ""
  const d = typeof value === "string" ? new Date(value) : value
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d)
}
