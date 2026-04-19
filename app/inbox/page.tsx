// Inbox conversation list. Rendered at /inbox.

import { AppShell } from "@/components/layout/app-shell"
import { InboxView } from "@/components/inbox/inbox-view"
import { getConversations, getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function InboxPage() {
  const [conversations, unreadCount, owner] = await Promise.all([
    getConversations(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <InboxView conversations={conversations} />
    </AppShell>
  )
}
