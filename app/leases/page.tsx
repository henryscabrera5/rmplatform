import { AppShell } from "@/components/layout/app-shell"
import { LeasesView } from "@/components/leases/leases-view"
import { getLeases } from "@/lib/data/leases"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function LeasesPage() {
  const [leases, unreadCount, owner] = await Promise.all([
    getLeases(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <LeasesView leases={leases} />
    </AppShell>
  )
}
