import Link from "next/link";
import { rlsDb } from "@/db/client";
import { listItemsByStatus } from "@/features/content-items/service";
import type { Session } from "@/lib/auth";
import type { ItemStatus } from "@/lib/constants";
import { fmtDateTime } from "@/lib/format";

export function loadByStatus(session: Session, status: ItemStatus) {
  return rlsDb(session.claims).tx((tx) => listItemsByStatus(tx, session, [status]));
}

export function TaskPanel({ title, empty, items, timezone, href }: {
  title: string;
  empty: string;
  items: Awaited<ReturnType<typeof loadByStatus>>;
  timezone: (clientId: string) => string;
  href: (item: { id: string; clientId: string }) => string;
}) {
  return (
    <section className="card space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {!items.length && <p className="text-sm text-muted-foreground">{empty}</p>}
      {items.slice(0, 3).map((item) => (
        <Link key={item.id} href={href(item)} className="block rounded-lg bg-surface-2 p-3 hover:shadow-raised">
          <span className="block text-sm font-medium">{item.title}</span>
          <span className="text-xs text-muted-foreground">{fmtDateTime(new Date(item.scheduledAt), timezone(item.clientId))}</span>
        </Link>
      ))}
      {items.length > 3 && <p className="text-xs text-muted-foreground">+{items.length - 3} lainnya</p>}
    </section>
  );
}
