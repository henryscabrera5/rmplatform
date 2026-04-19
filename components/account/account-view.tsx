"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useT } from "@/lib/i18n/LocaleProvider"

export function AccountView({ email }: { email: string | null }) {
  const t = useT()
  const supabase = createClient()

  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  )
  const [error, setError] = useState<string | null>(null)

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
      setError(updateError.message || t("account.password.error"))
      return
    }
    setStatus("saved")
    setPassword("")
    setConfirm("")
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground tracking-tight">
          {t("account.title")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t("account.subtitle")}
        </p>
      </div>

      <section className="bg-card border border-border rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">
          {t("account.email_section.title")}
        </h2>
        <p className="text-sm text-muted-foreground">{email ?? "—"}</p>
      </section>

      <section className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {t("account.password.title")}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {t("account.password.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">
              {t("account.password.new_label")}
            </Label>
            <Input
              id="new-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">
              {t("account.password.confirm_label")}
            </Label>
            <Input
              id="confirm-password"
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
              {t("account.password.saved")}
            </p>
          )}

          <Button type="submit" disabled={status === "saving"}>
            {status === "saving"
              ? t("account.password.submitting")
              : t("account.password.submit")}
          </Button>
        </form>
      </section>
    </div>
  )
}
