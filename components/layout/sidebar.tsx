"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Building2,
  Home,
  Users,
  FileText,
  CreditCard,
  Receipt,
  Wrench,
  FolderOpen,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/LocaleProvider";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

type NavItem = {
  labelKey: TranslationKey
  href: string
  icon: typeof LayoutDashboard
  badgeKey?: "inboxUnread"
}

const navItems: NavItem[] = [
  { labelKey: "nav.dashboard", href: "/", icon: LayoutDashboard },
  { labelKey: "nav.properties", href: "/properties", icon: Building2 },
  { labelKey: "nav.units", href: "/units", icon: Home },
  { labelKey: "nav.tenants", href: "/tenants", icon: Users },
  { labelKey: "nav.leases", href: "/leases", icon: FileText },
  { labelKey: "nav.payments", href: "/payments", icon: CreditCard },
  { labelKey: "nav.expenses", href: "/expenses", icon: Receipt },
  { labelKey: "nav.maintenance", href: "/maintenance", icon: Wrench },
  { labelKey: "nav.documents", href: "/documents", icon: FolderOpen },
  { labelKey: "nav.inbox", href: "/inbox", icon: MessageSquare, badgeKey: "inboxUnread" },
];

const comingSoon: NavItem[] = [
  { labelKey: "nav.analytics", href: "#", icon: BarChart3 },
];

export function Sidebar({ unreadCount = 0 }: { unreadCount?: number }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const t = useT();

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-300 ease-in-out shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className={cn("flex items-center h-16 border-b border-sidebar-border px-4 shrink-0", collapsed && "justify-center px-2")}>
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <span className="font-semibold text-sidebar-foreground text-base tracking-tight whitespace-nowrap">
              RMPlatform
            </span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto overflow-x-hidden">
        <div className="px-3 space-y-0.5">
          {!collapsed && (
            <p className="text-xs font-medium text-sidebar-foreground/40 uppercase tracking-wider px-2 pb-2">
              {t("nav.section.main")}
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const label = t(item.labelKey);
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            const showBadge = item.badgeKey === "inboxUnread" && unreadCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-2 py-2 rounded-md text-sm font-medium transition-colors group",
                  collapsed && "justify-center px-0",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                )}
                title={collapsed ? label : undefined}
              >
                <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground")} />
                {!collapsed && <span className="truncate">{label}</span>}
                {showBadge && !collapsed && (
                  <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold shrink-0">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
                {showBadge && collapsed && (
                  <span className="absolute right-1 top-1 w-2 h-2 rounded-full bg-primary" aria-hidden />
                )}
              </Link>
            );
          })}
        </div>

        {!collapsed && (
          <div className="px-3 mt-6 space-y-0.5">
            <p className="text-xs font-medium text-sidebar-foreground/40 uppercase tracking-wider px-2 pb-2">
              {t("nav.section.coming_soon")}
            </p>
            {comingSoon.map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.href}
                  className="flex items-center gap-3 px-2 py-2 rounded-md text-sm font-medium text-sidebar-foreground/30 cursor-not-allowed"
                >
                  <Icon className="w-4 h-4 shrink-0 text-sidebar-foreground/20" />
                  <span className="truncate">{t(item.labelKey)}</span>
                  <span className="ml-auto text-[10px] bg-sidebar-accent text-sidebar-foreground/40 px-1.5 py-0.5 rounded-full">
                    {t("nav.coming_soon_badge")}
                  </span>
                </span>
              );
            })}
          </div>
        )}
      </nav>

      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 z-10 w-6 h-6 rounded-full bg-sidebar border border-sidebar-border flex items-center justify-center text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors shadow-sm"
        aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
      >
        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  );
}
