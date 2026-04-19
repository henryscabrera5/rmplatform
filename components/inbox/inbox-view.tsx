"use client"

// Conversation list. Rendered at /inbox. Clicking a row navigates to the
// thread at /inbox/[tenant_id].

import Link from "next/link"
import { useMemo, useState } from "react"
import { Search, MessageSquare } from "lucide-react"
import { formatDate } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { ConversationRow } from "@/lib/data/inbox"
import type { TranslationKey } from "@/lib/i18n/dictionaries"

const channelKeyMap: Record<string, TranslationKey> = {
  whatsapp: "enum.message_channel.whatsapp",
  email: "enum.message_channel.email",
  sms: "enum.message_channel.sms",
  web: "enum.message_channel.web",
}

export function InboxView({
  conversations,
}: {
  conversations: ConversationRow[]
}) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) =>
      c.tenant_name.toLowerCase().includes(q) ||
      c.last_message_body.toLowerCase().includes(q)
    )
  }, [conversations, search])

  const totalUnread = conversations.reduce((a, c) => a + c.unread_count, 0)

  return (
    <div className="p-6 space-y-6 max-w-[1200px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("inbox.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {totalUnread > 0
              ? t("inbox.subtitle_unread", { count: totalUnread })
              : t("inbox.subtitle_clear")}
          </p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder={t("inbox.search_placeholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-4 py-14 flex flex-col items-center gap-3 text-muted-foreground">
            <MessageSquare className="w-8 h-8 text-muted-foreground/40" />
            <p className="text-sm">{t("inbox.empty")}</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((c) => {
              const preview =
                c.last_message_direction === "outbound"
                  ? `${t("inbox.you_prefix")}: ${c.last_message_body}`
                  : c.last_message_body
              return (
                <li key={c.tenant_id}>
                  <Link
                    href={`/inbox/${c.tenant_id}`}
                    className="flex items-start gap-4 px-4 py-3 hover:bg-secondary/40 transition-colors"
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-medium">
                      {initials(c.tenant_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <p
                          className={
                            c.unread_count > 0
                              ? "font-semibold text-foreground truncate"
                              : "font-medium text-foreground truncate"
                          }
                        >
                          {c.tenant_name}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          · {t(channelKeyMap[c.last_message_channel] ?? "enum.message_channel.whatsapp")}
                        </span>
                        <span className="ml-auto text-xs text-muted-foreground shrink-0">
                          {formatDate(c.last_message_at, localeTag)}
                        </span>
                      </div>
                      <p
                        className={
                          c.unread_count > 0
                            ? "mt-1 text-sm text-foreground line-clamp-1"
                            : "mt-1 text-sm text-muted-foreground line-clamp-1"
                        }
                      >
                        {preview}
                      </p>
                    </div>
                    {c.unread_count > 0 && (
                      <span className="mt-1 shrink-0 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-medium">
                        {c.unread_count}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase()
  return (parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)).toUpperCase()
}
