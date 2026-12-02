import { sql } from "drizzle-orm";
import { boolean, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import {
  ASSET_PROVIDERS,
  FORMATS,
  ITEM_KINDS,
  ITEM_STATUSES,
  PLATFORMS,
  PRODUCTION_STATUSES,
} from "../../lib/constants";
import type { BriefSnapshot } from "../../features/content-items/snapshot";
import { clients, profiles } from "./clients";
import { createdAt, id, isAdmin, policy, updatedAt } from "./helpers";
import { contentPlans } from "./plans";

export const itemStatus = pgEnum("item_status", ITEM_STATUSES);
export const contentFormat = pgEnum("content_format", FORMATS);
export const platform = pgEnum("platform", PLATFORMS);
export const productionStatus = pgEnum("production_status", PRODUCTION_STATUSES);
export const itemKind = pgEnum("item_kind", ITEM_KINDS);
export const assetProvider = pgEnum("asset_provider", ASSET_PROVIDERS);
export const reviewStage = pgEnum("review_stage", ["brief", "preview"]);

const masterColumns = () => ({
  id: id(),
  // null = berlaku untuk semua client
  clientId: uuid("client_id").references(() => clients.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
});

export const contentPillars = pgTable("content_pillars", masterColumns(), (t) => [
  policy.select("content_pillars_select", sql`${t.clientId} is null or ${isAdmin} or public.is_client_member(${t.clientId})`),
  policy.all("content_pillars_admin_write", isAdmin),
]);

export const funnelStages = pgTable("funnel_stages", masterColumns(), (t) => [
  policy.select("funnel_stages_select", sql`${t.clientId} is null or ${isAdmin} or public.is_client_member(${t.clientId})`),
  policy.all("funnel_stages_admin_write", isAdmin),
]);

export const contentItems = pgTable(
  "content_items",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => contentPlans.id, { onDelete: "cascade" }),
    kind: itemKind("kind").notNull().default("haltev"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    title: text("title").notNull(),
    format: contentFormat("format").notNull(),
    platforms: platform("platforms").array().notNull(),
    pillarId: uuid("pillar_id")
      .notNull()
      .references(() => contentPillars.id),
    funnelStageId: uuid("funnel_stage_id")
      .notNull()
      .references(() => funnelStages.id),
    productionStatus: productionStatus("production_status").notNull().default("belum_dibuat"),
    visualDescription: text("visual_description").notNull(),
    caption: text("caption").notNull().default(""),
    clientNote: text("client_note").notNull().default(""),
    series: text("series").notNull().default(""),
    companionContent: text("companion_content").notNull().default(""),
    neededAssets: text("needed_assets").notNull().default(""),
    assetProvider: assetProvider("asset_provider"),
    status: itemStatus("status").notNull().default("draft"),
    // Terisi saat pertama kali dikirim; item yang belum pernah dikirim tidak terlihat client.
    firstSentAt: timestamp("first_sent_at", { withTimezone: true }),
    currentBriefVersion: integer("current_brief_version").notNull().default(0),
    currentPreviewVersion: integer("current_preview_version").notNull().default(0),
    changedSinceReview: boolean("changed_since_review").notNull().default(false),
    movedFromDate: date("moved_from_date"),
    moveReason: text("move_reason"),
    cancelReason: text("cancel_reason"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("content_items_plan_idx").on(t.planId),
    index("content_items_client_status_idx").on(t.clientId, t.status),
    policy.select(
      "content_items_select",
      sql`${isAdmin} or (public.is_client_member(${t.clientId}) and ${t.firstSentAt} is not null and ${t.status} <> 'draft')`,
    ),
    policy.all("content_items_admin_write", isAdmin),
  ],
);

export const contentItemVersions = pgTable(
  "content_item_versions",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
    stage: reviewStage("stage").notNull(),
    version: integer("version").notNull(),
    snapshot: jsonb("snapshot").$type<BriefSnapshot>().notNull(),
    createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    unique("content_item_versions_unique").on(t.itemId, t.stage, t.version),
    policy.select("content_item_versions_select", sql`public.can_view_item(${t.itemId})`),
    policy.insert("content_item_versions_admin_insert", isAdmin),
  ],
);
