"use client"

// Thread view for a single tenant. Lists messages chronologically with
// inbound on the left, outbound on the right. Includes a reply form and a
// per-message "Promote to maintenance request" control.

import { useEffect, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Wrench } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatDate } from "@/lib/format"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import {
  markConversationReadAction,
  promoteToMaintenanceAction,
  sendWhatsAppAction,
} from "@/app/actions/messages"
import type { ThreadContext, ThreadMessage } from "@/lib/data/inbox"
import type { Enums } from "@/lib/database.types"
import type { TranslationKey } from "@/lib/i18n/dictionaries"

const sendErrorKey: Record<string, TranslationKey> = {
  not_authenticated: "thread.error.not_authenticated",
  empty_body: "thread.error.empty_body",
  body_too_long: "thread.error.body_too_long",
  tenant_not_found: "thread.error.tenant_not_found",
  tenant_missing_phone: "thread.error.tenant_missing_phone",
  insert_failed: "thread.error.insert_failed",
}

const promoteErrorKey: Record<string, TranslationKey> = {
  not_authenticated: "thread.error.not_authenticated",
  missing_title: "thread.promote.error.missing_title",
  message_not_found: "thread.promote.error.message_not_found",
  message_no_tenant: "thread.promote.error.message_no_tenant",
  no_property_for_tenant: "thread.promote.error.no_property_for_tenant",
  insert_failed: "thread.promote.error.insert_failed",
}

const priorities: Array<Enums<"maintenance_priority">> = [
  "low",
  "medium",
  "high",
  "urgent",
]

const priorityKey: Record<Enums<"maintenance_priority">, TranslationKey> = {
  low: "enum.maintenance_priority.low",
  medium: "enum.maintenance_priority.medium",
  high: "enum.maintenance_priority.high",
  urgent: "enum.maintenance_priority.urgent",
}

export function ThreadView({ thread }: { thread: ThreadContext }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const router = useRouter()
  const [body, setBody] = useState("")
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const tenantName = `${thread.tenant.first_name} ${thread.tenant.last_name}`

  // Mark as read on mount.
  useEffect(() => {
    markConversationReadAction(thread.tenant.id)
  }, [thread.tenant.id])

  function handleSend(formData: FormData) {
    const text = String(formData.get("body") ?? "").trim()
    if (!text) {
      setError(t("thread.error.empty_body"))
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await sendWhatsAppAction(thread.tenant.id, text)
      if (!res.ok) {
        const key = sendErrorKey[res.error.split(":")[0]]
        setError(key ? t(key) : res.error)
        return
      }
      setBody("")
      router.refresh()
    })
  }

  const canReply = Boolean(thread.tenant.phone)

  return (
    <div className="flex flex-col h-full max-w-[960px]">
      {/* Header */}
      <div className="border-b border-border px-6 py-4 flex items-center gap-3">
        <Link
          href="/inbox"
          className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors"
          aria-label={t("thread.back_to_inbox")}
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-medium">
          {initials(tenantName)}
        </div>
        <div>
          <h1 className="text-base font-semibold text-foreground">{tenantName}</h1>
          <p className="text-xs text-muted-foreground">
            {thread.tenant.phone ?? t("thread.no_phone")}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-3">
        {thread.messages.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center mt-12">
            {t("thread.empty")}
          </p>
        ) : (
          thread.messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              localeTag={localeTag}
              tenantName={tenantName}
              onPromoted={() => router.refresh()}
            />
          ))
        )}
      </div>

      {/* Reply form */}
      <form
        action={handleSend}
        className="border-t border-border px-6 py-4 space-y-2"
      >
        <textarea
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          placeholder={
            canReply ? t("thread.reply_placeholder") : t("thread.reply_disabled")
          }
          disabled={!canReply}
          maxLength={1500}
          className="w-full py-2 px-3 rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-60"
        />
        {error && (
          <p
            role="alert"
            className="text-xs text-destructive bg-destructive/5 border border-destructive/20 rounded-md px-2.5 py-1.5"
          >
            {error}
          </p>
        )}
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {t("thread.channel_note")}
          </span>
          <Button
            type="submit"
            size="sm"
            disabled={!canReply || pending || body.trim().length === 0}
          >
            {pending ? t("thread.sending") : t("thread.send")}
          </Button>
        </div>
      </form>
    </div>
  )
}

function MessageBubble({
  message,
  localeTag,
  tenantName,
  onPromoted,
}: {
  message: ThreadMessage
  localeTag: string
  tenantName: string
  onPromoted: () => void
}) {
  const t = useT()
  const isInbound = message.direction === "inbound"
  return (
    <div
      className={
        isInbound ? "flex items-end gap-2" : "flex items-end gap-2 flex-row-reverse"
      }
    >
      <div
        className={
          isInbound
            ? "max-w-[70%] bg-secondary text-foreground rounded-2xl rounded-bl-sm px-3.5 py-2 text-sm"
            : "max-w-[70%] bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-3.5 py-2 text-sm"
        }
      >
        <p className="whitespace-pre-wrap break-words">{message.body}</p>
        {message.attachments.length > 0 && (
          <ul className="mt-1.5 space-y-1">
            {message.attachments.map((url, i) => (
              <li key={i}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs underline underline-offset-2 opacity-80 hover:opacity-100"
                >
                  {t("thread.attachment_n", { n: i + 1 })}
                </a>
              </li>
            ))}
          </ul>
        )}
        <p
          className={
            isInbound
              ? "mt-1 text-[10px] text-muted-foreground"
              : "mt-1 text-[10px] text-primary-foreground/70"
          }
        >
          {formatDate(message.created_at, localeTag)}
        </p>
      </div>
      {isInbound && (
        <PromoteButton
          message={message}
          tenantName={tenantName}
          onPromoted={onPromoted}
        />
      )}
    </div>
  )
}

function PromoteButton({
  message,
  tenantName,
  onPromoted,
}: {
  message: ThreadMessage
  tenantName: string
  onPromoted: () => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(formData: FormData) {
    setError(null)
    const title = String(formData.get("title") ?? "")
    const priority = String(formData.get("priority") ?? "medium") as Enums<"maintenance_priority">
    startTransition(async () => {
      const res = await promoteToMaintenanceAction(message.id, { title, priority })
      if (!res.ok) {
        const key = promoteErrorKey[res.error.split(":")[0]]
        setError(key ? t(key) : res.error)
        return
      }
      setOpen(false)
      onPromoted()
    })
  }

  const defaultTitle = message.body.slice(0, 80)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setError(null)
      }}
    >
      <button
        type="button"
        title={t("thread.promote.cta")}
        className="shrink-0 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
        onClick={() => setOpen(true)}
      >
        <Wrench className="w-3.5 h-3.5" />
      </button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("thread.promote.title")}</DialogTitle>
          <DialogDescription>
            {t("thread.promote.subtitle", { tenant: tenantName })}
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4 text-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("thread.promote.field.title")}
            </span>
            <input
              type="text"
              name="title"
              required
              defaultValue={defaultTitle}
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("thread.promote.field.priority")}
            </span>
            <select
              name="priority"
              defaultValue="medium"
              className="py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {t(priorityKey[p])}
                </option>
              ))}
            </select>
          </label>
          {error && (
            <p
              role="alert"
              className="text-xs text-destructive bg-destructive/5 border border-destructive/20 rounded-md px-2.5 py-1.5"
            >
              {error}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t("thread.promote.cancel")}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? t("thread.promote.creating") : t("thread.promote.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase()
  return (parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)).toUpperCase()
}
