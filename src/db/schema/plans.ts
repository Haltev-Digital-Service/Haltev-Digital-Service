import { sql } from "drizzle-orm";
import { date, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { PLAN_STATUSES } from "../../lib/constants";
import { clients } from "./clients";
import { createdAt, id, isAdmin, policy, updatedAt } from "./helpers";
import { contentItems } from "./items";

export const planStatus = pgEnum("plan_status", PLAN_STATUSES);

export type ChecklistEntry = { label: string; done: boolean };

export const contentPlans = pgTable(
  "content_plans",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    periodStart: date("period_start").notNull(),
    periodEnd: date("period_end").notNull(),
    summaryNotes: text("summary_notes").notNull().default(""),
    status: planStatus("status").notNull().default("draft"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("content_plans_client_idx").on(t.clientId),
    // Plan draft belum terlihat client.
    policy.select(
      "content_plans_select",
      sql`${isAdmin} or (public.is_client_member(${t.clientId}) and ${t.status} <> 'draft')`,
    ),
    policy.all("content_plans_admin_write", isAdmin),
  ],
);

export const shootDays = pgTable(
  "shoot_days",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => contentPlans.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    title: text("title").notNull(),
    notes: text("notes").notNull().default(""),
    checklist: jsonb("checklist").$type<ChecklistEntry[]>().notNull().default([]),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("shoot_days_plan_idx").on(t.planId),
    policy.select("shoot_days_select", sql`public.can_view_plan(${t.planId})`),
    policy.all("shoot_days_admin_write", isAdmin),
  ],
);

export const shootDayItems = pgTable(
  "shoot_day_items",
  {
    shootDayId: uuid("shoot_day_id")
      .notNull()
      .references(() => shootDays.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.shootDayId, t.itemId] }),
    policy.select("shoot_day_items_select", sql`public.can_view_item(${t.itemId})`),
    policy.all("shoot_day_items_admin_write", isAdmin),
  ],
);
