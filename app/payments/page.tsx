import { AppShell } from "@/components/layout/app-shell"
import { PaymentsView } from "@/components/payments/payments-view"
import { getPayments } from "@/lib/data/payments"
import { getActiveLeaseOptions } from "@/lib/data/active-leases"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function PaymentsPage() {
  const [payments, activeLeases, unreadCount, owner] = await Promise.all([
    getPayments(),
    getActiveLeaseOptions(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <PaymentsView payments={payments} activeLeases={activeLeases} />
    </AppShell>
  )
}
