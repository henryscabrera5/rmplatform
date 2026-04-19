// Shared authenticated-app shell. Stays a client component so existing
// interactive pages can keep using it directly. The Topbar fetches the
// current owner itself if one isn't passed in. The Sidebar can receive an
// unread-message count so the Inbox entry shows a badge.

"use client"

import { Sidebar } from "./sidebar"
import { Topbar, type TopbarOwner } from "./topbar"

export function AppShell({
  children,
  owner,
  unreadCount = 0,
}: {
  children: React.ReactNode
  owner?: TopbarOwner | null
  unreadCount?: number
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar unreadCount={unreadCount} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar owner={owner ?? undefined} />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
