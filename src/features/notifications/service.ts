import "server-only";
import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { rlsDb, type Tx } from "@/db/client";
import { clientMembers, notifications, type NotificationPayload } from "@/db/schema";
import type { Session } from "@/lib/auth";

/** Notifikasi dari aksi admin ke Owner & Staf. (Tanpa RETURNING: baris milik user lain.) */
export async function notifyMembers(tx: Tx, clientId: string, type: string, payload: NotificationPayload) {
  const members = await tx
    .select({ userId: clientMembers.userId })
    .from(clientMembers)
    .where(eq(clientMembers.clientId, clientId));
  if (members.length === 0) return;
  await tx.insert(notifications).values(members.map(({ userId }) => ({ userId, clientId, type, payload })));
}

export function listNotifications(session: Session) {
  return rlsDb(session.claims).tx(async (tx) => {
    const items = await tx
      .select()
      .from(notifications)
      .where(eq(notifications.userId, session.userId))
      .orderBy(desc(notifications.createdAt))
      .limit(30);
    const [{ unread }] = await tx
      .select({ unread: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, session.userId), isNull(notifications.readAt)));
    return { items, unread };
  });
}

/** ids kosong = tandai semua. */
export function markRead(session: Session, ids: string[]) {
  return rlsDb(session.claims).tx(async (tx) => {
    await tx
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.userId, session.userId),
          isNull(notifications.readAt),
          ids.length ? inArray(notifications.id, ids) : undefined,
        ),
      );
  });
}
