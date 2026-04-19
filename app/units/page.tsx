import { AppShell } from "@/components/layout/app-shell"
import { UnitsView } from "@/components/units/units-view"
import { getUnits } from "@/lib/data/units"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function UnitsPage() {
  const [units, unreadCount, owner] = await Promise.all([
    getUnits(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <UnitsView units={units} />
    </AppShell>
  )
}
