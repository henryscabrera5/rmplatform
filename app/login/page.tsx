"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Building2 } from "lucide-react"
import { useT } from "@/lib/i18n/LocaleProvider"

type Mode = "password" | "magic" | "reset"

function LoginInner() {
  const t = useT()
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get("next") ?? "/"

  const [mode, setMode] = useState<Mode>("password")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  )
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault()
    setStatus("sending")
    setError(null)

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      setStatus("error")
      setError(
        /invalid.*credentials/i.test(signInError.message)
          ? t("login.error.invalid_credentials")
          : signInError.message,
      )
      return
    }

    // Successful password sign-in — cookies are set; push to the next URL.
    router.push(next)
    router.refresh()
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault()
    setStatus("sending")
    setError(null)

    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
      next,
    )}`
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    })

    if (otpError) {
      setStatus("error")
      setError(
        /rate.*limit/i.test(otpError.message)
          ? t("login.error.rate_limit")
          : otpError.message,
      )
      return
    }

    setStatus("sent")
  }

  async function handleResetRequest(e: React.FormEvent) {
    e.preventDefault()
    setStatus("sending")
    setError(null)

    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
      "/auth/reset-password",
    )}`
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      { redirectTo },
    )

    if (resetError) {
      setStatus("error")
      setError(
        /rate.*limit/i.test(resetError.message)
          ? t("login.error.rate_limit")
          : resetError.message,
      )
      return
    }

    setStatus("sent")
  }

  const heading =
    mode === "reset" ? t("login.reset.title") : t("login.title")
  const subtitle =
    mode === "reset"
      ? t("login.reset.subtitle")
      : mode === "password"
      ? t("login.subtitle_password")
      : t("login.subtitle")

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-sm bg-background border rounded-lg p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <span className="font-semibold text-lg">{t("login.brand")}</span>
        </div>

        <div>
          <h1 className="text-xl font-semibold tracking-tight">{heading}</h1>
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        </div>

        {status === "sent" && mode === "magic" ? (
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
        ) : status === "sent" && mode === "reset" ? (
          <div className="text-sm space-y-3">
            <p className="font-medium">{t("login.reset.sent")}</p>
            <button
              type="button"
              onClick={() => {
                setStatus("idle")
                setMode("password")
              }}
              className="text-primary hover:underline text-xs"
            >
              {t("login.reset.back")}
            </button>
          </div>
        ) : mode === "password" ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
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
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("login.password_label")}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("login.password_placeholder")}
                required
                autoComplete="current-password"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              type="submit"
              className="w-full"
              disabled={status === "sending"}
            >
              {status === "sending"
                ? t("login.submitting_password")
                : t("login.submit_password")}
            </Button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode("magic")
                  setStatus("idle")
                  setError(null)
                }}
                className="text-primary hover:underline"
              >
                {t("login.use_magic_instead")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("reset")
                  setStatus("idle")
                  setError(null)
                }}
                className="text-muted-foreground hover:underline"
              >
                {t("login.forgot_password")}
              </button>
            </div>
          </form>
        ) : mode === "magic" ? (
          <form onSubmit={handleMagicLink} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-magic">{t("login.email_label")}</Label>
              <Input
                id="email-magic"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("login.email_placeholder")}
                required
                autoFocus
                autoComplete="email"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              type="submit"
              className="w-full"
              disabled={status === "sending"}
            >
              {status === "sending" ? t("login.submitting") : t("login.submit")}
            </Button>

            <div className="text-xs text-center">
              <button
                type="button"
                onClick={() => {
                  setMode("password")
                  setStatus("idle")
                  setError(null)
                }}
                className="text-primary hover:underline"
              >
                {t("login.use_password_instead")}
              </button>
            </div>
          </form>
        ) : (
          // mode === "reset"
          <form onSubmit={handleResetRequest} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-reset">{t("login.email_label")}</Label>
              <Input
                id="email-reset"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("login.email_placeholder")}
                required
                autoFocus
                autoComplete="email"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              type="submit"
              className="w-full"
              disabled={status === "sending"}
            >
              {status === "sending"
                ? t("login.reset.submitting")
                : t("login.reset.submit")}
            </Button>

            <div className="text-xs text-center">
              <button
                type="button"
                onClick={() => {
                  setMode("password")
                  setStatus("idle")
                  setError(null)
                }}
                className="text-muted-foreground hover:underline"
              >
                {t("login.reset.back")}
              </button>
            </div>
          </form>
        )}

        <p className="text-xs text-muted-foreground text-center">
          {t("login.terms")}
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  // useSearchParams needs Suspense in Next 16.
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  )
}
