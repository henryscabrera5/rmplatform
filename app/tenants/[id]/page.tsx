import { notFound } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { TenantDetailView } from "@/components/tenants/tenant-detail-view"
import { getTenantDetail } from "@/lib/data/tenant-detail"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function TenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [tenant, unreadCount, owner] = await Promise.all([
    getTenantDetail(id),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  if (!tenant) notFound()

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <TenantDetailView tenant={tenant} />
    </AppShell>
  )
}
