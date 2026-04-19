"use client"

// Modal form for manually logging a rent payment. Pre-fills the amount and
// currency from the selected lease's monthly rent, accepts an optional
// receipt file (uploaded to the `receipts` Supabase Storage bucket via the
// server action), and closes on success.

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus } from "lucide-react"
import { useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import { logPaymentAction } from "@/app/actions/payments"
import type { ActiveLeaseOption } from "@/lib/data/active-leases"

const methodKeyMap: Record<string, TranslationKey> = {
  bank_transfer: "enum.payment_method.bank_transfer",
  check: "enum.payment_method.check",
  cash: "enum.payment_method.cash",
  online: "enum.payment_method.online",
  other: "enum.payment_method.other",
}

const errorKeyMap: Record<string, TranslationKey> = {
  not_authenticated: "log_payment.error.not_authenticated",
  missing_lease: "log_payment.error.missing_lease",
  missing_due_date: "log_payment.error.missing_due_date",
  invalid_amount: "log_payment.error.invalid_amount",
  lease_not_found: "log_payment.error.lease_not_found",
  receipt_too_large: "log_payment.error.receipt_too_large",
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function defaultDueDate(billingDay: number): string {
  // Next occurrence of the lease's billing day (e.g. the 1st).
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = Math.min(billingDay, 28)
  const thisMonth = new Date(year, month, day)
  if (thisMonth >= new Date(year, month, now.getDate())) {
    return thisMonth.toISOString().slice(0, 10)
  }
  const nextMonth = new Date(year, month + 1, day)
  return nextMonth.toISOString().slice(0, 10)
}

export function LogPaymentDialog({
  leases,
}: {
  leases: ActiveLeaseOption[]
}) {
  const t = useT()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [leaseId, setLeaseId] = useState<string>(leases[0]?.id ?? "")

  const selectedLease = useMemo(
    () => leases.find((l) => l.id === leaseId) ?? null,
    [leases, leaseId],
  )

  function handleSubmit(formData: FormData) {
    setError(null)
    startTransition(async () => {
      const res = await logPaymentAction(formData)
      if (!res.ok) {
        const mappedKey = errorKeyMap[res.error.split(":")[0]]
        setError(mappedKey ? t(mappedKey) : res.error)
        return
      }
      setOpen(false)
      router.refresh()
    })
  }

  const disabled = leases.length === 0

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setError(null)
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2" disabled={disabled}>
          <Plus className="w-4 h-4" /> {t("payments.register")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("log_payment.title")}</DialogTitle>
          <DialogDescription>{t("log_payment.subtitle")}</DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="grid grid-cols-2 gap-4 text-sm">
          {/* Lease */}
          <label className="col-span-2 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.lease")}
            </span>
            <select
              name="lease_id"
              value={leaseId}
              onChange={(e) => setLeaseId(e.target.value)}
              required
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {leases.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.tenant_name} — {l.property_name} · {t("common.unit_prefix")} {l.unit_number}
                </option>
              ))}
            </select>
          </label>

          {/* Due date */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.due_date")}
            </span>
            <input
              type="date"
              name="due_date"
              required
              defaultValue={
                selectedLease
                  ? defaultDueDate(selectedLease.billing_day)
                  : todayIso()
              }
              key={leaseId /* reset when lease changes */}
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          {/* Paid date */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.paid_date")}
            </span>
            <input
              type="date"
              name="paid_date"
              defaultValue={todayIso()}
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          {/* Amount */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.amount")}{" "}
              {selectedLease ? (
                <span className="text-muted-foreground/70">
                  ({selectedLease.currency})
                </span>
              ) : null}
            </span>
            <input
              type="number"
              name="amount"
              required
              min="0"
              step="0.01"
              defaultValue={selectedLease?.monthly_rent ?? ""}
              key={`amount-${leaseId}`}
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          {/* Method */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.method")}
            </span>
            <select
              name="method"
              defaultValue="bank_transfer"
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {Object.entries(methodKeyMap).map(([value, key]) => (
                <option key={value} value={value}>
                  {t(key)}
                </option>
              ))}
            </select>
          </label>

          {/* Reference */}
          <label className="col-span-2 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.reference")}
            </span>
            <input
              type="text"
              name="reference"
              placeholder={t("log_payment.field.reference_placeholder")}
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          {/* Receipt */}
          <label className="col-span-2 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.receipt")}
            </span>
            <input
              type="file"
              name="receipt"
              accept="image/*,application/pdf"
              className="text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-border file:bg-secondary file:text-foreground hover:file:bg-secondary/80 file:cursor-pointer"
            />
            <span className="text-xs text-muted-foreground/70">
              {t("log_payment.field.receipt_hint")}
            </span>
          </label>

          {/* Notes */}
          <label className="col-span-2 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("log_payment.field.notes")}
            </span>
            <textarea
              name="notes"
              rows={2}
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="col-span-2 text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          <DialogFooter className="col-span-2">
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t("log_payment.cancel")}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || disabled}>
              {pending ? t("log_payment.saving") : t("log_payment.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
