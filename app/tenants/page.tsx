import { AppShell } from "@/components/layout/app-shell"
import { TenantsView } from "@/components/tenants/tenants-view"
import { getTenants } from "@/lib/data/tenants"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function TenantsPage() {
  const [tenants, unreadCount, owner] = await Promise.all([
    getTenants(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <TenantsView tenants={tenants} />
    </AppShell>
  )
}
