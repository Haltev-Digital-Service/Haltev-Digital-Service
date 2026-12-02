import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { clients, profiles } from "./clients";
import { createdAt, id, isAdmin, policy } from "./helpers";

export type NotificationPayload = { title: string; itemId?: string; planId?: string };

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    payload: jsonb("payload").$type<NotificationPayload>().notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("notifications_user_idx").on(t.userId, t.createdAt),
    policy.select("notifications_select_own", sql`${t.userId} = auth.uid()`),
    // Hanya read_at yang boleh diubah (GRANT kolom di migrasi custom).
    policy.update("notifications_update_own", sql`${t.userId} = auth.uid()`),
    policy.insert("notifications_admin_insert", isAdmin),
  ],
);

/** Jejak audit: tidak ada kebijakan update/delete. */
export const activityLogs = pgTable(
  "activity_logs",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => profiles.id, { onDelete: "set null" }),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    action: text("action").notNull(),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [
    index("activity_logs_entity_idx").on(t.entityType, t.entityId),
    index("activity_logs_client_idx").on(t.clientId, t.createdAt),
    policy.select(
      "activity_logs_select",
      sql`${isAdmin} or (public.is_client_member(${t.clientId})
        and (${t.entityType} <> 'content_item' or public.can_view_item(${t.entityId}))
        and (${t.entityType} <> 'content_plan' or public.can_view_plan(${t.entityId})))`,
    ),
    policy.insert("activity_logs_admin_insert", sql`${isAdmin} and ${t.actorId} = auth.uid()`),
  ],
);
