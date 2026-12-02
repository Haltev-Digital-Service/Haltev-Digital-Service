import { sql } from "drizzle-orm";
import { boolean, check, index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { clients, profiles } from "./clients";
import { createdAt, id, isAdmin, policy } from "./helpers";
import { contentItems, contentItemVersions, reviewStage } from "./items";
import { contentPlans } from "./plans";

export const reviewDecision = pgEnum("review_decision", ["approve", "revise"]);
export const commentKind = pgEnum("comment_kind", ["normal", "revision"]);

/** Bukti persetujuan: tidak ada kebijakan update/delete. Status item diubah oleh trigger. */
export const reviewDecisions = pgTable(
  "review_decisions",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => contentItemVersions.id, { onDelete: "cascade" }),
    stage: reviewStage("stage").notNull(),
    decision: reviewDecision("decision").notNull(),
    comment: text("comment"),
    decidedBy: uuid("decided_by")
      .notNull()
      .references(() => profiles.id),
    previousChangedFlag: boolean("previous_changed_flag").notNull().default(false),
    undoneAt: timestamp("undone_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("review_decisions_item_idx").on(t.itemId),
    check(
      "review_decisions_revise_needs_comment",
      sql`${t.decision} = 'approve' or length(trim(coalesce(${t.comment}, ''))) > 0`,
    ),
    policy.select("review_decisions_select", sql`public.can_view_item(${t.itemId})`),
    // Hanya Owner (PRD §9.2).
    policy.insert(
      "review_decisions_owner_insert",
      sql`public.is_client_owner(${t.clientId}) and ${t.decidedBy} = auth.uid()`,
    ),
  ],
);

export const comments = pgTable(
  "comments",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    // Tepat satu dari itemId / planId (komentar plan dipakai untuk ringkasan & jadwal syuting).
    itemId: uuid("item_id").references(() => contentItems.id, { onDelete: "cascade" }),
    planId: uuid("plan_id").references(() => contentPlans.id, { onDelete: "cascade" }),
    versionId: uuid("version_id").references(() => contentItemVersions.id, { onDelete: "set null" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id),
    body: text("body").notNull(),
    kind: commentKind("kind").notNull().default("normal"),
    createdAt: createdAt(),
  },
  (t) => [
    index("comments_item_idx").on(t.itemId),
    index("comments_plan_idx").on(t.planId),
    check("comments_one_target", sql`num_nonnulls(${t.itemId}, ${t.planId}) = 1`),
    check("comments_body_not_blank", sql`length(trim(${t.body})) > 0`),
    policy.select(
      "comments_select",
      sql`case when ${t.itemId} is not null then public.can_view_item(${t.itemId}) else public.can_view_plan(${t.planId}) end`,
    ),
    // Komentar 'revision' hanya dibuat oleh trigger review.
    policy.insert(
      "comments_insert",
      sql`${t.authorId} = auth.uid() and ${t.kind} = 'normal'
        and (${isAdmin} or public.is_client_member(${t.clientId}))
        and public.comment_target_ok(${t.clientId}, ${t.itemId}, ${t.planId})`,
    ),
  ],
);
