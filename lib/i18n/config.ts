// Central i18n configuration. Spanish is the default because our core users
// (Henry's parents and their tenants) are Nicaraguan. English is the
// alternate for bilingual staff and for Henry, who flips between both.

export const locales = ["es", "en"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "es"
export const LOCALE_COOKIE = "rmp_locale"

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value)
}
