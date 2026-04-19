import { AppShell } from "@/components/layout/app-shell"
import { AccountView } from "@/components/account/account-view"
import { getCurrentOwner } from "@/lib/data/owner"
import { getUnreadCount } from "@/lib/data/inbox"

export default async function AccountPage() {
  const [owner, unreadCount] = await Promise.all([
    getCurrentOwner(),
    getUnreadCount(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <AccountView email={owner?.email ?? null} />
    </AppShell>
  )
}
