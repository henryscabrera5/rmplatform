"use server"

// Server action that writes the locale cookie. Called from the client-side
// language toggle. The action itself doesn't redirect — the caller triggers
// router.refresh() so server components re-render with the new locale.

import { cookies } from "next/headers"
import { isLocale, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config"

export async function setLocaleAction(locale: Locale) {
  if (!isLocale(locale)) return
  const store = await cookies()
  store.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // one year
    sameSite: "lax",
  })
}
