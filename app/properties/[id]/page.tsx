import { notFound } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { PropertyDetailView } from "@/components/properties/property-detail-view"
import { getPropertyDetail } from "@/lib/data/property-detail"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [property, unreadCount, owner] = await Promise.all([
    getPropertyDetail(id),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  if (!property) notFound()

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <PropertyDetailView property={property} />
    </AppShell>
  )
}
