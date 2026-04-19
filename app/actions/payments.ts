"use server"

// Server action: log a manual payment.
//
// 1. Looks up the target lease (RLS guarantees it belongs to the caller).
// 2. Uploads the optional receipt file to the `receipts` storage bucket
//    under <owner_id>/<lease_id>/<uuid>-<sanitized-filename>.
// 3. Inserts a payment row. Status derives from paid_date:
//      • paid_date set + amount >= monthly rent → 'paid'
//      • paid_date set + amount <  monthly rent → 'partial'
//      • paid_date null + due_date <  today    → 'overdue'
//      • paid_date null + due_date >= today    → 'pending'
// 4. Revalidates the /payments list so the new row shows up immediately.

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { getCurrentOwner } from "@/lib/data/owner"
import type { Enums } from "@/lib/database.types"

const ALLOWED_METHODS = ["bank_transfer", "check", "cash", "online", "other"] as const

export type LogPaymentResult =
  | { ok: true; payment_id: string }
  | { ok: false; error: string }

function sanitizeFilename(name: string) {
  return name
    .replace(/[^\w.\-]+/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120) || "receipt"
}

export async function logPaymentAction(
  formData: FormData,
): Promise<LogPaymentResult> {
  const owner = await getCurrentOwner()
  if (!owner) return { ok: false, error: "not_authenticated" }

  const leaseId = String(formData.get("lease_id") ?? "")
  const dueDate = String(formData.get("due_date") ?? "")
  const paidDateRaw = String(formData.get("paid_date") ?? "")
  const paidDate = paidDateRaw.trim() === "" ? null : paidDateRaw
  const amountRaw = String(formData.get("amount") ?? "")
  const amount = Number.parseFloat(amountRaw)
  const methodRaw = String(formData.get("method") ?? "")
  const method = methodRaw && ALLOWED_METHODS.includes(methodRaw as (typeof ALLOWED_METHODS)[number])
    ? (methodRaw as Enums<"payment_method">)
    : null
  const reference = (String(formData.get("reference") ?? "").trim() || null)
  const notes = (String(formData.get("notes") ?? "").trim() || null)
  const receiptFile = formData.get("receipt") as File | null

  // Basic validation.
  if (!leaseId) return { ok: false, error: "missing_lease" }
  if (!dueDate) return { ok: false, error: "missing_due_date" }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: "invalid_amount" }
  }

  const supabase = await createClient()

  // Resolve the lease (RLS will filter it out if the caller doesn't own it).
  const { data: lease, error: leaseErr } = await supabase
    .from("leases")
    .select("id, tenant_id, property_id, unit_id, currency, monthly_rent")
    .eq("id", leaseId)
    .maybeSingle()

  if (leaseErr || !lease) return { ok: false, error: "lease_not_found" }

  // Derive status.
  const today = new Date().toISOString().slice(0, 10)
  const monthlyRent = Number(lease.monthly_rent)
  let status: Enums<"payment_status">
  if (paidDate) {
    status = amount + 0.01 < monthlyRent ? "partial" : "paid"
  } else {
    status = dueDate < today ? "overdue" : "pending"
  }

  // Upload receipt (if any) before inserting the row.
  let receiptUrl: string | null = null
  if (receiptFile && typeof receiptFile === "object" && receiptFile.size > 0) {
    if (receiptFile.size > 10 * 1024 * 1024) {
      return { ok: false, error: "receipt_too_large" }
    }
    const ext = sanitizeFilename(receiptFile.name)
    const path = `${owner.id}/${leaseId}/${crypto.randomUUID()}-${ext}`
    const { error: upErr } = await supabase.storage
      .from("receipts")
      .upload(path, receiptFile, {
        contentType: receiptFile.type || "application/octet-stream",
        upsert: false,
      })
    if (upErr) return { ok: false, error: `receipt_upload_failed:${upErr.message}` }
    receiptUrl = path
  }

  const { data: inserted, error: insErr } = await supabase
    .from("payments")
    .insert({
      owner_id: owner.id,
      lease_id: leaseId,
      tenant_id: lease.tenant_id,
      property_id: lease.property_id,
      unit_id: lease.unit_id,
      amount,
      currency: lease.currency,
      due_date: dueDate,
      paid_date: paidDate,
      status,
      method,
      reference,
      receipt_url: receiptUrl,
      notes,
    })
    .select("id")
    .maybeSingle()

  if (insErr || !inserted) {
    // Best-effort cleanup: remove the orphaned receipt.
    if (receiptUrl) {
      await supabase.storage.from("receipts").remove([receiptUrl]).catch(() => {})
    }
    return { ok: false, error: `payment_insert_failed:${insErr?.message ?? "unknown"}` }
  }

  revalidatePath("/payments")
  revalidatePath(`/tenants/${lease.tenant_id}`)
  revalidatePath(`/properties/${lease.property_id}`)

  return { ok: true, payment_id: inserted.id }
}
