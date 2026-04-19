"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Bell, Search, Sun, Moon, ChevronDown, User, Settings, LogOut } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { createClient } from "@/lib/supabase/client"
import { useT } from "@/lib/i18n/LocaleProvider"
import { LanguageToggle } from "./language-toggle"

export type TopbarOwner = {
  full_name: string
  role: "admin" | "owner"
  email: string | null
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function Topbar({ owner: ownerProp }: { owner?: TopbarOwner | null }) {
  const t = useT()
  const [darkMode, setDarkMode] = useState(false)
  const [owner, setOwner] = useState<TopbarOwner | null>(ownerProp ?? null)

  // If no owner was passed in from the server, fetch it ourselves using the
  // browser Supabase client. This lets any page — server or client — drop in
  // the shell without having to plumb owner data through.
  useEffect(() => {
    if (ownerProp !== undefined) {
      setOwner(ownerProp ?? null)
      return
    }

    let cancelled = false
    ;(async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        if (!cancelled) setOwner(null)
        return
      }

      const { data } = await supabase
        .from("owners")
        .select("full_name, role, email")
        .or(`auth_user_id.eq.${user.id},email.eq.${user.email ?? ""}`)
        .limit(1)
        .maybeSingle()

      if (!cancelled) setOwner((data as TopbarOwner) ?? null)
    })()

    return () => {
      cancelled = true
    }
  }, [ownerProp])

  function toggleDark() {
    setDarkMode(!darkMode)
    document.documentElement.classList.toggle("dark")
  }

  const displayName = owner?.full_name ?? t("topbar.role.guest")
  const roleLabel =
    owner?.role === "admin"
      ? t("topbar.role.admin")
      : owner
      ? t("topbar.role.owner")
      : ""

  return (
    <header className="h-16 border-b border-border bg-card flex items-center px-6 gap-4 shrink-0">
      {/* Search */}
      <div className="flex-1 max-w-md relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder={t("topbar.search_placeholder")}
          className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-secondary border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
        />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <LanguageToggle />

        <button
          onClick={toggleDark}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          aria-label={t("topbar.toggle_theme")}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button className="relative w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full" />
          <span className="sr-only">{t("topbar.notifications")}</span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg hover:bg-secondary transition-colors focus:outline-none focus:ring-2 focus:ring-ring">
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold shrink-0">
                {initials(displayName)}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-sm font-medium text-foreground leading-none">{displayName}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{roleLabel}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>{t("topbar.menu.account")}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/account" className="flex w-full items-center">
                  <User className="mr-2 h-4 w-4" />
                  {t("topbar.menu.profile")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/account" className="flex w-full items-center">
                  <Settings className="mr-2 h-4 w-4" />
                  {t("topbar.menu.settings")}
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="text-destructive focus:text-destructive">
              <form action="/auth/signout" method="post" className="w-full">
                <button type="submit" className="flex w-full items-center">
                  <LogOut className="mr-2 h-4 w-4" />
                  {t("topbar.menu.signout")}
                </button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
