// Pure translator logic — no React, no cookies. Shared between server and
// client helpers so we have a single {placeholder} interpolation rule.

import { dictionaries, type TranslationKey } from "./dictionaries"
import type { Locale } from "./config"

export type TranslateFn = (
  key: TranslationKey,
  vars?: Record<string, string | number>,
) => string

export function createTranslator(locale: Locale): TranslateFn {
  const dict = dictionaries[locale] ?? dictionaries.es
  return (key, vars) => {
    const raw = (dict as Record<string, string>)[key] ?? key
    if (!vars) return raw
    return raw.replace(/\{(\w+)\}/g, (_, name) =>
      name in vars ? String(vars[name]) : `{${name}}`,
    )
  }
}
