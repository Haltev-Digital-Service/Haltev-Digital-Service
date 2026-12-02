import "server-only";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { rlsDb, type Tx } from "@/db/client";
import {
  clients, comments, contentItems, contentItemVersions, contentPillars, contentPlans, funnelStages, profiles, reviewDecisions,
} from "@/db/schema";
import { listActivity, logActivity } from "@/features/activity/service";
import { notifyMembers } from "@/features/notifications/service";
import type { Session } from "@/lib/auth";
import type { ProductionStatus } from "@/lib/constants";
import { utcToZonedParts, zonedToUtc } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { assertCan, roleFor } from "@/lib/permissions";
import { nextStatus, type ItemEvent } from "./machine";
import type { ItemInput } from "./schemas";
import { changedFields, type BriefSnapshot } from "./snapshot";

type ItemRow = typeof contentItems.$inferSelect;
export type ItemView = ItemRow & { pillarName: string; funnelStageName: string; currentVersionId: string | null };

// ---------- Baca ----------

function selectItems(tx: Tx) {
  return tx
    .select({
      item: contentItems,
      pillarName: contentPillars.name,
      funnelStageName: funnelStages.name,
      currentVersionId: contentItemVersions.id,
    })
    .from(contentItems)
    .leftJoin(
      contentItemVersions,
      and(
        eq(contentItemVersions.itemId, contentItems.id),
        eq(contentItemVersions.stage, "brief"),
        eq(contentItemVersions.version, contentItems.currentBriefVersion),
      ),
    )
    .innerJoin(contentPillars, eq(contentPillars.id, contentItems.pillarId))
    .innerJoin(funnelStages, eq(funnelStages.id, contentItems.funnelStageId));
}

const flatten = ({ item, ...extra }: { item: ItemRow } & Omit<ItemView, keyof ItemRow>): ItemView => ({
  ...item,
  ...extra,
});

/**
 * Saat admin sedang merevisi (revisi_brief), client tetap melihat versi terakhir yang dikirim,
 * bukan perubahan yang belum selesai.
 */
async function asSeenBy(tx: Tx, session: Session, items: ItemView[]): Promise<ItemView[]> {
  if (session.isAdmin) return items;
  const revising = items.filter((i) => i.status === "revisi_brief");
  if (!revising.length) return items;
  const versions = await tx
    .select()
    .from(contentItemVersions)
    .where(and(inArray(contentItemVersions.itemId, revising.map((i) => i.id)), eq(contentItemVersions.stage, "brief")));
  return items.map((item) => {
    if (item.status !== "revisi_brief") return item;
    const version = versions.find((v) => v.itemId === item.id && v.version === item.currentBriefVersion);
    if (!version) return item;
    return { ...item, ...version.snapshot, scheduledAt: new Date(version.snapshot.scheduledAt) };
  });
}

export async function listPlanItems(tx: Tx, session: Session, planId: string) {
  const rows = await selectItems(tx).where(eq(contentItems.planId, planId)).orderBy(asc(contentItems.scheduledAt));
  return asSeenBy(tx, session, rows.map(flatten));
}

export async function listItemsByStatus(tx: Tx, session: Session, statuses: ItemRow["status"][], limit = 100) {
  const rows = await selectItems(tx)
    .where(inArray(contentItems.status, statuses))
    .orderBy(asc(contentItems.scheduledAt))
    .limit(limit);
  return asSeenBy(tx, session, rows.map(flatten));
}

export function getItemDetail(session: Session, itemId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const rows = await selectItems(tx).where(eq(contentItems.id, itemId));
    if (!rows[0]) return null;
    const [item] = await asSeenBy(tx, session, [flatten(rows[0])]);
    const [context] = await tx
      .select({ plan: contentPlans, clientName: clients.name, timezone: clients.timezone })
      .from(contentPlans)
      .innerJoin(clients, eq(clients.id, contentPlans.clientId))
      .where(eq(contentPlans.id, item.planId));

    const versions = await tx
      .select({ version: contentItemVersions, author: profiles.fullName })
      .from(contentItemVersions)
      .leftJoin(profiles, eq(profiles.id, contentItemVersions.createdBy))
      .where(eq(contentItemVersions.itemId, itemId))
      .orderBy(desc(contentItemVersions.version));
    const decisions = await tx
      .select({ decision: reviewDecisions, name: profiles.fullName })
      .from(reviewDecisions)
      .leftJoin(profiles, eq(profiles.id, reviewDecisions.decidedBy))
      .where(and(eq(reviewDecisions.itemId, itemId), isNull(reviewDecisions.undoneAt)))
      .orderBy(desc(reviewDecisions.createdAt));

    return {
      item,
      ...context,
      versions: versions.map((v) => ({ ...v.version, author: v.author ?? "" })),
      decisions: decisions.map((d) => ({ ...d.decision, name: d.name ?? "" })),
      comments: await listItemComments(tx, itemId),
      activity: await listActivity(tx, "content_item", itemId),
    };
  });
}

function listItemComments(tx: Tx, itemId: string) {
  return tx
    .select({
      id: comments.id,
      body: comments.body,
      kind: comments.kind,
      createdAt: comments.createdAt,
      authorName: profiles.fullName,
      authorEmail: profiles.email,
      authorIsAdmin: profiles.isHaltevAdmin,
    })
    .from(comments)
    .innerJoin(profiles, eq(profiles.id, comments.authorId))
    .where(eq(comments.itemId, itemId))
    .orderBy(asc(comments.createdAt));
}

// ---------- Master data ----------

export async function listMaster(tx: Tx, clientId?: string) {
  const scope = (column: typeof contentPillars.clientId | typeof funnelStages.clientId) =>
    clientId ? or(isNull(column), eq(column, clientId)) : isNull(column);
  return {
    pillars: await tx.select().from(contentPillars).where(scope(contentPillars.clientId)).orderBy(asc(contentPillars.position), asc(contentPillars.name)),
    funnelStages: await tx.select().from(funnelStages).where(scope(funnelStages.clientId)).orderBy(asc(funnelStages.position), asc(funnelStages.name)),
  };
}

export function getMaster(session: Session, clientId?: string) {
  return rlsDb(session.claims).tx((tx) => listMaster(tx, clientId));
}

export function addMaster(session: Session, type: "pillar" | "funnel", name: string) {
  assertCan(session, "master.manage");
  const table = type === "pillar" ? contentPillars : funnelStages;
  return rlsDb(session.claims).tx(async (tx) => {
    const [{ next }] = await tx.select({ next: sql<number>`coalesce(max(${table.position}), 0) + 1`.mapWith(Number) }).from(table);
    await tx.insert(table).values({ name, position: next });
  });
}

export function deleteMaster(session: Session, type: "pillar" | "funnel", id: string) {
  assertCan(session, "master.manage");
  const table = type === "pillar" ? contentPillars : funnelStages;
  // Yang masih dipakai konten ditolak oleh foreign key.
  return rlsDb(session.claims).tx(async (tx) => {
    await tx.delete(table).where(eq(table.id, id));
  });
}

// ---------- Tulis ----------

async function lockItem(tx: Tx, itemId: string) {
  const [item] = await tx.select().from(contentItems).where(eq(contentItems.id, itemId)).for("update");
  if (!item) throw new AppError("NOT_FOUND", "Konten tidak ditemukan.");
  return item;
}

async function planContext(tx: Tx, planId: string) {
  const [row] = await tx
    .select({ plan: contentPlans, timezone: clients.timezone })
    .from(contentPlans)
    .innerJoin(clients, eq(clients.id, contentPlans.clientId))
    .where(eq(contentPlans.id, planId));
  if (!row) throw new AppError("NOT_FOUND", "Plan tidak ditemukan.");
  return row;
}

async function buildSnapshot(tx: Tx, item: ItemRow): Promise<BriefSnapshot> {
  const [pillar] = await tx.select().from(contentPillars).where(eq(contentPillars.id, item.pillarId));
  const [funnel] = await tx.select().from(funnelStages).where(eq(funnelStages.id, item.funnelStageId));
  return {
    kind: item.kind,
    scheduledAt: item.scheduledAt.toISOString(),
    title: item.title,
    format: item.format,
    platforms: item.platforms,
    pillarId: item.pillarId,
    pillarName: pillar?.name ?? "",
    funnelStageId: item.funnelStageId,
    funnelStageName: funnel?.name ?? "",
    visualDescription: item.visualDescription,
    caption: item.caption,
    clientNote: item.clientNote,
    series: item.series,
    companionContent: item.companionContent,
    neededAssets: item.neededAssets,
    assetProvider: item.assetProvider,
  };
}

/** Bekukan isi brief sebagai versi baru dan kirim ke antrian review. */
async function createBriefVersion(tx: Tx, session: Session, item: ItemRow) {
  const version = item.currentBriefVersion + 1;
  await tx.insert(contentItemVersions).values({
    clientId: item.clientId,
    itemId: item.id,
    stage: "brief",
    version,
    snapshot: await buildSnapshot(tx, item),
    createdBy: session.userId,
  });
  await tx
    .update(contentItems)
    .set({
      status: "menunggu_review_brief",
      currentBriefVersion: version,
      firstSentAt: item.firstSentAt ?? new Date(),
      changedSinceReview: version > 1,
    })
    .where(eq(contentItems.id, item.id));
  return version;
}

function toColumns(values: ItemInput, timezone: string) {
  const { date, time, moveReason: _ignored, ...rest } = values;
  void _ignored;
  return { ...rest, scheduledAt: zonedToUtc(date, time, timezone) };
}

function assertInPeriod(date: string, plan: { periodStart: string; periodEnd: string }) {
  if (date < plan.periodStart || date > plan.periodEnd) {
    throw new AppError("VALIDATION", "Tanggal tayang di luar periode plan.", { date: "Di luar periode plan" });
  }
}

export function createItem(session: Session, planId: string, values: ItemInput) {
  return rlsDb(session.claims).tx(async (tx) => {
    const { plan, timezone } = await planContext(tx, planId);
    assertCan(session, "plan.write", plan.clientId);
    assertInPeriod(values.date, plan);
    const [item] = await tx
      .insert(contentItems)
      .values({ ...toColumns(values, timezone), planId, clientId: plan.clientId })
      .returning({ id: contentItems.id });
    await logActivity(tx, { clientId: plan.clientId, actorId: session.userId, entityType: "content_item", entityId: item.id, action: "item_created" });
    return item;
  });
}

export function updateItem(session: Session, itemId: string, values: ItemInput) {
  return rlsDb(session.claims).tx(async (tx) => {
    const item = await lockItem(tx, itemId);
    assertCan(session, "plan.write", item.clientId);
    const { plan, timezone } = await planContext(tx, item.planId);
    assertInPeriod(values.date, plan);

    const editable = ["draft", "menunggu_review_brief", "revisi_brief", "brief_disetujui", "produksi"];
    if (!editable.includes(item.status)) {
      throw new AppError("CONFLICT", "Konten dengan status ini belum bisa diubah.");
    }

    const columns = toColumns(values, timezone);
    const updated: ItemRow = { ...item, ...columns };
    const changed = changedFields(await buildSnapshot(tx, item), await buildSnapshot(tx, updated));

    // PRD §9.8: pemindahan tanggal menyimpan tanggal asal dan alasan.
    const oldDate = utcToZonedParts(item.scheduledAt, timezone).date;
    let move: { movedFromDate: string | null; moveReason: string | null } | undefined;
    if (item.firstSentAt && oldDate !== values.date) {
      const origin = item.movedFromDate ?? oldDate;
      if (origin === values.date) {
        move = { movedFromDate: null, moveReason: null };
      } else {
        if (!values.moveReason) {
          throw new AppError("VALIDATION", "Isi alasan pemindahan tanggal.", { moveReason: "Wajib diisi" });
        }
        move = { movedFromDate: origin, moveReason: values.moveReason };
      }
    }

    await tx.update(contentItems).set({ ...columns, ...move }).where(eq(contentItems.id, itemId));

    const base = { clientId: item.clientId, actorId: session.userId, entityType: "content_item" as const, entityId: itemId };
    // PRD §9.7: isi/jadwal yang sudah dikirim berubah → versi baru, review ulang.
    const needsReview = changed.length > 0 && ["menunggu_review_brief", "brief_disetujui", "produksi"].includes(item.status);
    if (needsReview) {
      const version = await createBriefVersion(tx, session, { ...updated, ...move });
      await logActivity(tx, { ...base, action: "brief_updated", meta: { version, fields: changed } });
      await notifyMembers(tx, item.clientId, "brief_submitted", { title: `Brief diperbarui: ${updated.title}`, itemId });
    } else if (changed.length > 0) {
      await logActivity(tx, { ...base, action: "item_updated", meta: { fields: changed } });
    }
    if (item.productionStatus !== values.productionStatus) {
      await logActivity(tx, { ...base, action: "production_status_changed", meta: { to: values.productionStatus } });
    }
    return { needsReview };
  });
}

/** Kirim atau kirim ulang satu item pada plan yang sudah terkirim. */
export function submitItem(session: Session, itemId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const item = await lockItem(tx, itemId);
    assertCan(session, "plan.send", item.clientId);
    const { plan } = await planContext(tx, item.planId);
    if (plan.status !== "sent") throw new AppError("CONFLICT", "Kirim plan terlebih dahulu.");
    nextStatus(item.status, "SUBMIT_BRIEF", roleFor(session, item.clientId));
    const version = await createBriefVersion(tx, session, item);
    await logActivity(tx, { clientId: item.clientId, actorId: session.userId, entityType: "content_item", entityId: itemId, action: "brief_submitted", meta: { version } });
    await notifyMembers(tx, item.clientId, "brief_submitted", { title: `Menunggu review: ${item.title}`, itemId });
  });
}

/** Dipakai content-plans saat mengirim plan. Mengembalikan jumlah item yang dikirim. */
export async function submitDraftItems(tx: Tx, session: Session, planId: string) {
  const drafts = await tx
    .select()
    .from(contentItems)
    .where(and(eq(contentItems.planId, planId), eq(contentItems.status, "draft")))
    .for("update");
  for (const item of drafts) {
    const version = await createBriefVersion(tx, session, item);
    await logActivity(tx, { clientId: item.clientId, actorId: session.userId, entityType: "content_item", entityId: item.id, action: "brief_submitted", meta: { version } });
  }
  return drafts.length;
}

/** Satu pintu transisi status untuk aksi non-review. Keputusan review diterapkan trigger. */
export async function transition(
  tx: Tx,
  session: Session,
  itemId: string,
  event: Extract<ItemEvent, "START_PRODUCTION" | "CANCEL">,
  extra: Partial<Pick<ItemRow, "cancelReason">> = {},
) {
  const item = await lockItem(tx, itemId);
  const status = nextStatus(item.status, event, roleFor(session, item.clientId));
  await tx.update(contentItems).set({ status, ...extra }).where(eq(contentItems.id, itemId));
  return item;
}

export function startProduction(session: Session, itemId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const item = await transition(tx, session, itemId, "START_PRODUCTION");
    await logActivity(tx, { clientId: item.clientId, actorId: session.userId, entityType: "content_item", entityId: itemId, action: "production_started" });
  });
}

export function cancelItem(session: Session, itemId: string, reason: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const item = await transition(tx, session, itemId, "CANCEL", { cancelReason: reason });
    await logActivity(tx, { clientId: item.clientId, actorId: session.userId, entityType: "content_item", entityId: itemId, action: "item_cancelled", meta: { reason } });
    if (item.firstSentAt) {
      await notifyMembers(tx, item.clientId, "item_cancelled", { title: `Konten dibatalkan: ${item.title}`, itemId });
    }
  });
}

export function setProductionStatus(session: Session, itemId: string, productionStatus: ProductionStatus) {
  return rlsDb(session.claims).tx(async (tx) => {
    const item = await lockItem(tx, itemId);
    assertCan(session, "plan.write", item.clientId);
    await tx.update(contentItems).set({ productionStatus }).where(eq(contentItems.id, itemId));
    await logActivity(tx, { clientId: item.clientId, actorId: session.userId, entityType: "content_item", entityId: itemId, action: "production_status_changed", meta: { to: productionStatus } });
  });
}

/** Salin isi brief menjadi item draft baru (PRD F2). `scheduledAt` & `planId` bisa diganti. */
export async function copyItem(tx: Tx, session: Session, item: ItemRow, target: { planId: string; scheduledAt: Date }) {
  const [copy] = await tx
    .insert(contentItems)
    .values({
      clientId: item.clientId,
      planId: target.planId,
      scheduledAt: target.scheduledAt,
      kind: item.kind,
      title: item.title,
      format: item.format,
      platforms: item.platforms,
      pillarId: item.pillarId,
      funnelStageId: item.funnelStageId,
      visualDescription: item.visualDescription,
      caption: item.caption,
      clientNote: item.clientNote,
      series: item.series,
      companionContent: item.companionContent,
      neededAssets: item.neededAssets,
      assetProvider: item.assetProvider,
    })
    .returning({ id: contentItems.id });
  await logActivity(tx, { clientId: item.clientId, actorId: session.userId, entityType: "content_item", entityId: copy.id, action: "item_created", meta: { copiedFrom: item.id } });
  return copy;
}

export function duplicateItem(session: Session, itemId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const item = await lockItem(tx, itemId);
    assertCan(session, "plan.write", item.clientId);
    return copyItem(tx, session, item, { planId: item.planId, scheduledAt: item.scheduledAt });
  });
}
