// Individual thread view. Rendered at /inbox/[tenantId].

import { notFound } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { ThreadView } from "@/components/inbox/thread-view"
import { getThread, getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

type Params = Promise<{ tenantId: string }>

export default async function ThreadPage({ params }: { params: Params }) {
  const { tenantId } = await params

  const [thread, unreadCount, owner] = await Promise.all([
    getThread(tenantId),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  if (!thread) notFound()

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <ThreadView thread={thread} />
    </AppShell>
  )
}
