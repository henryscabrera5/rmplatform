"use client"

// Client-side locale context. The root layout reads the locale cookie on the
// server, passes it down, and the provider exposes both the current locale
// and a memoised translator to every client component.

import { createContext, useContext, useMemo } from "react"
import { createTranslator, type TranslateFn } from "./translator"
import type { Locale } from "./config"

type LocaleContextValue = {
  locale: Locale
  t: TranslateFn
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale
  children: React.ReactNode
}) {
  const value = useMemo<LocaleContextValue>(
    () => ({ locale, t: createTranslator(locale) }),
    [locale],
  )
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale(): Locale {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error("useLocale must be used inside <LocaleProvider>")
  return ctx.locale
}

export function useT(): TranslateFn {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error("useT must be used inside <LocaleProvider>")
  return ctx.t
}
