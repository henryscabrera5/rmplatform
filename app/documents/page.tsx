import { AppShell } from "@/components/layout/app-shell"
import { DocumentsView } from "@/components/documents/documents-view"
import { getDocuments } from "@/lib/data/documents"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function DocumentsPage() {
  const [documents, unreadCount, owner] = await Promise.all([
    getDocuments(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <DocumentsView documents={documents} />
    </AppShell>
  )
}
