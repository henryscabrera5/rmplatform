"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Building2 } from "lucide-react"
import { useT } from "@/lib/i18n/LocaleProvider"

function ResetPasswordInner() {
  const t = useT()
  const router = useRouter()
  const supabase = createClient()

  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  )
  const [error, setError] = useState<string | null>(null)
  const [hasSession, setHasSession] = useState<boolean | null>(null)

  // If the user landed here directly without a recovery session, show the
  // expired-link message rather than a form that won't work.
  useEffect(() => {
    let cancelled = false
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled) setHasSession(Boolean(session))
    })
    return () => {
      cancelled = true
    }
  }, [supabase])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError(t("reset_password.too_short"))
      return
    }
    if (password !== confirm) {
      setError(t("reset_password.mismatch"))
      return
    }

    setStatus("saving")
    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      setStatus("error")
      setError(updateError.message || t("reset_password.error"))
      return
    }
    setStatus("saved")
    setTimeout(() => {
      router.push("/")
      router.refresh()
    }, 500)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-sm bg-background border rounded-lg p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <span className="font-semibold text-lg">{t("login.brand")}</span>
        </div>

        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {t("reset_password.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("reset_password.subtitle")}
          </p>
        </div>

        {hasSession === false ? (
          <div className="text-sm space-y-3">
            <p className="text-destructive">{t("reset_password.no_session")}</p>
            <Link
              href="/login"
              className="text-primary hover:underline text-xs"
            >
              {t("reset_password.back_to_login")}
            </Link>
          </div>
        ) : hasSession === null ? (
          <p className="text-sm text-muted-foreground">…</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">
                {t("reset_password.password_label")}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoFocus
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">
                {t("reset_password.confirm_label")}
              </Label>
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {status === "saved" && (
              <p className="text-sm text-success">
                {t("reset_password.success")}
              </p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={status === "saving" || status === "saved"}
            >
              {status === "saving"
                ? t("reset_password.submitting")
                : t("reset_password.submit")}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordInner />
    </Suspense>
  )
}
