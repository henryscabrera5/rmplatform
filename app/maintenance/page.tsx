import { AppShell } from "@/components/layout/app-shell"
import { MaintenanceView } from "@/components/maintenance/maintenance-view"
import { getMaintenance } from "@/lib/data/maintenance"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function MaintenancePage() {
  const [requests, unreadCount, owner] = await Promise.all([
    getMaintenance(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <MaintenanceView requests={requests} />
    </AppShell>
  )
}
