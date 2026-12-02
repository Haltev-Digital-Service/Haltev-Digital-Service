import "server-only";
import { desc, and, eq } from "drizzle-orm";
import type { Tx } from "@/db/client";
import { activityLogs, profiles } from "@/db/schema";

type Entry = {
  clientId: string;
  actorId: string;
  entityType: "client" | "content_plan" | "content_item";
  entityId: string;
  action: string;
  meta?: Record<string, unknown>;
};

/** Untuk aksi admin. Aksi Owner/Staf dicatat oleh trigger database. */
export async function logActivity(tx: Tx, entry: Entry) {
  await tx.insert(activityLogs).values({ ...entry, meta: entry.meta ?? {} });
}

export async function listActivity(tx: Tx, entityType: Entry["entityType"], entityId: string) {
  return tx
    .select({
      id: activityLogs.id,
      action: activityLogs.action,
      meta: activityLogs.meta,
      createdAt: activityLogs.createdAt,
      actorName: profiles.fullName,
      actorEmail: profiles.email,
    })
    .from(activityLogs)
    .leftJoin(profiles, eq(profiles.id, activityLogs.actorId))
    .where(and(eq(activityLogs.entityType, entityType), eq(activityLogs.entityId, entityId)))
    .orderBy(desc(activityLogs.createdAt));
}
