import { LogOut } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import type { Session } from "@/lib/auth";
import { initials } from "@/lib/format";
import { Logo } from "./logo";
import { BottomNav, SidebarNav } from "./nav";
import { ThemeToggle } from "./theme-toggle";

export function AppShell({
    area,
    session,
    reviewCount,
    switcher,
    panel,
    children,
}: {
    area: "admin" | "portal";
    session: Session;
    reviewCount?: number;
    switcher?: React.ReactNode;
    panel?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-svh">
            <aside className="sticky top-0 hidden h-svh w-[72px] shrink-0 flex-col gap-4 p-3 md:flex xl:w-[264px] xl:p-4">
                <Link href="/" className="flex justify-center xl:justify-start">
                    <span className="xl:hidden">
                        <Logo compact />
                    </span>
                    <span className="hidden xl:block">
                        <Logo />
                    </span>
                </Link>
                {switcher && <div className="hidden xl:block">{switcher}</div>}
                <SidebarNav area={area} reviewCount={reviewCount} />
                <div className="mt-auto flex flex-col items-center gap-2 xl:flex-row">
                    <ThemeToggle />
                    <form action={signOutAction}>
                        <Button variant="ghost" size="icon" type="submit" aria-label="Keluar">
                            <LogOut />
                        </Button>
                    </form>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex items-center gap-3 px-4 py-3 md:px-5">
                    <Link href="/" className="md:hidden">
                        <Logo compact />
                    </Link>
                    <div className="min-w-0 flex-1">
                        {switcher && <div className="max-w-60 xl:hidden">{switcher}</div>}
                    </div>
                    <NotificationBell userId={session.userId} area={area} />
                    <span className="md:hidden">
                        <ThemeToggle />
                    </span>
                    <span
                        title={`${session.fullName} (${session.email})`}
                        className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-medium text-secondary-foreground"
                    >
                        {initials(session.fullName)}
                    </span>
                </header>
                <div className="flex flex-1 flex-col gap-4 px-4 pb-24 md:px-5 md:pb-8 xl:flex-row xl:items-start xl:gap-5">
                    <main className="min-w-0 flex-1 space-y-4 md:space-y-5">{children}</main>
                    {panel && <aside className="w-full shrink-0 space-y-4 xl:w-[340px] 2xl:w-[380px]">{panel}</aside>}
                </div>
            </div>
            <BottomNav area={area} reviewCount={reviewCount} />
        </div>
    );
}
