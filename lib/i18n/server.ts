// Server-side helpers. Reads the locale cookie inside a Server Component or
// route handler and returns a translator bound to that locale.

import { cookies } from "next/headers"
import { createTranslator, type TranslateFn } from "./translator"
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config"

export async function getLocale(): Promise<Locale> {
  const store = await cookies()
  const value = store.get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : defaultLocale
}

export async function getT(): Promise<TranslateFn> {
  const locale = await getLocale()
  return createTranslator(locale)
}
