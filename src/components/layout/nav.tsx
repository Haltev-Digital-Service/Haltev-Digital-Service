"use client";

import { Building2, CalendarRange, LayoutDashboard, ListChecks, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Area = "admin" | "portal";

const NAV = {
  admin: [
    { href: "/admin", label: "Ringkasan", short: "Ringkasan", icon: LayoutDashboard },
    { href: "/admin/clients", label: "Client", short: "Client", icon: Building2 },
    { href: "/admin/plans", label: "Content Plan", short: "Plan", icon: CalendarRange },
    { href: "/admin/settings", label: "Pengaturan", short: "Atur", icon: Settings },
  ],
  portal: [
    { href: "/portal", label: "Beranda", short: "Beranda", icon: LayoutDashboard },
    { href: "/portal/plans", label: "Content Plan", short: "Plan", icon: CalendarRange },
    { href: "/portal/review", label: "Perlu Review", short: "Review", icon: ListChecks },
    { href: "/portal/team", label: "Tim", short: "Akun", icon: Users },
  ],
};

const isActive = (pathname: string, href: string) =>
  href === "/admin" || href === "/portal" ? pathname === href : pathname.startsWith(href);

function Count({ value }: { value: number }) {
  return (
    <span className="grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] leading-5 text-white dark:text-background">
      {value}
    </span>
  );
}

export function SidebarNav({ area, reviewCount = 0 }: { area: Area; reviewCount?: number }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {NAV[area].map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            title={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-md px-3 text-sm text-muted-foreground hover:bg-card/60 xl:justify-start",
              active && "bg-card font-medium text-foreground shadow-raised",
            )}
          >
            <Icon className={cn("size-5", active && "text-primary")} strokeWidth={1.75} aria-hidden />
            <span className="sr-only xl:not-sr-only xl:flex-1">{label}</span>
            {href === "/portal/review" && reviewCount > 0 && (
              <span className="hidden xl:block"><Count value={reviewCount} /></span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ area, reviewCount = 0 }: { area: Area; reviewCount?: number }) {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t bg-card md:hidden">
      {NAV[area].map(({ href, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground", active && "font-medium text-primary")}
          >
            <Icon className="size-5" aria-hidden />
            {short}
            {href === "/portal/review" && reviewCount > 0 && (
              <span className="absolute top-1 left-1/2 ml-1"><Count value={reviewCount} /></span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
