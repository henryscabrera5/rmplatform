"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Building2 } from "lucide-react"
import { useT } from "@/lib/i18n/LocaleProvider"

export default function LoginPage() {
  const t = useT()
  const searchParams = useSearchParams()
  const next = searchParams.get("next") ?? "/"
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus("sending")
    setError(null)

    const supabase = createClient()
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    })

    if (error) {
      setStatus("error")
      setError(error.message)
    } else {
      setStatus("sent")
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-sm bg-background border rounded-lg p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <span className="font-semibold text-lg">{t("login.brand")}</span>
        </div>

        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t("login.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("login.subtitle")}</p>
        </div>

        {status === "sent" ? (
          <div className="text-sm space-y-3">
            <p className="font-medium">{t("login.sent.heading")}</p>
            <p className="text-muted-foreground">
              {t("login.sent.body_before")}
              <span className="font-medium text-foreground">{email}</span>
              {t("login.sent.body_after")}
            </p>
            <button
              type="button"
              onClick={() => {
                setStatus("idle")
                setEmail("")
              }}
              className="text-primary hover:underline text-xs"
            >
              {t("login.sent.change_email")}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("login.email_label")}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("login.email_placeholder")}
                required
                autoFocus
              />
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button type="submit" className="w-full" disabled={status === "sending"}>
              {status === "sending" ? t("login.submitting") : t("login.submit")}
            </Button>
          </form>
        )}

        <p className="text-xs text-muted-foreground text-center">{t("login.terms")}</p>
      </div>
    </div>
  )
}
