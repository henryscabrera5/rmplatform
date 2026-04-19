"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Languages } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { setLocaleAction } from "@/app/actions/locale"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import { locales, type Locale } from "@/lib/i18n/config"
import { cn } from "@/lib/utils"

const labelKey = {
  es: "topbar.language.es",
  en: "topbar.language.en",
} as const

export function LanguageToggle() {
  const locale = useLocale()
  const t = useT()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function choose(next: Locale) {
    if (next === locale) return
    startTransition(async () => {
      await setLocaleAction(next)
      router.refresh()
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors",
            isPending && "opacity-60",
          )}
          aria-label={t("topbar.language.label")}
        >
          <Languages className="w-4 h-4" />
          <span className="sr-only">{t("topbar.language.label")}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>{t("topbar.language.label")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {locales.map((code) => (
          <DropdownMenuItem
            key={code}
            onClick={() => choose(code)}
            className="flex items-center justify-between"
          >
            <span>{t(labelKey[code])}</span>
            {locale === code && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
