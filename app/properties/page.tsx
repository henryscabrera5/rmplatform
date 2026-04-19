import { AppShell } from "@/components/layout/app-shell"
import { PropertiesView } from "@/components/properties/properties-view"
import { getProperties } from "@/lib/data/properties"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function PropertiesPage() {
  const [properties, unreadCount, owner] = await Promise.all([
    getProperties(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <PropertiesView properties={properties} />
    </AppShell>
  )
}
