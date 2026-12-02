import "server-only";
import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { rlsDb, type Tx } from "@/db/client";
import { clients, comments, contentItems, contentPlans, profiles, shootDayItems, shootDays } from "@/db/schema";
import { logActivity } from "@/features/activity/service";
import { copyItem, listMaster, listPlanItems, submitDraftItems } from "@/features/content-items/service";
import { notifyMembers } from "@/features/notifications/service";
import type { Session } from "@/lib/auth";
import { addDays, daysBetween } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import type { PlanInput, ShootDayInput } from "./schemas";

export function listPlans(session: Session, clientId?: string) {
  return rlsDb(session.claims).tx((tx) =>
    tx
      .select({ plan: contentPlans, clientName: clients.name })
      .from(contentPlans)
      .innerJoin(clients, eq(clients.id, contentPlans.clientId))
      .where(clientId ? eq(contentPlans.clientId, clientId) : undefined)
      .orderBy(desc(contentPlans.periodStart)),
  );
}

export function getPlanDetail(session: Session, planId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const [row] = await tx
      .select({ plan: contentPlans, clientName: clients.name, timezone: clients.timezone })
      .from(contentPlans)
      .innerJoin(clients, eq(clients.id, contentPlans.clientId))
      .where(eq(contentPlans.id, planId));
    if (!row) return null;

    const days = await tx.select().from(shootDays).where(eq(shootDays.planId, planId)).orderBy(asc(shootDays.date), asc(shootDays.position));
    const links = days.length
      ? await tx.select().from(shootDayItems).where(inArray(shootDayItems.shootDayId, days.map((d) => d.id)))
      : [];
    const planComments = await tx
      .select({
        id: comments.id, body: comments.body, kind: comments.kind, createdAt: comments.createdAt,
        authorName: profiles.fullName, authorEmail: profiles.email, authorIsAdmin: profiles.isHaltevAdmin,
      })
      .from(comments)
      .innerJoin(profiles, eq(profiles.id, comments.authorId))
      .where(eq(comments.planId, planId))
      .orderBy(asc(comments.createdAt));

    return {
      ...row,
      items: await listPlanItems(tx, session, planId),
      shootDays: days.map((d) => ({ ...d, itemIds: links.filter((l) => l.shootDayId === d.id).map((l) => l.itemId) })),
      comments: planComments,
      master: await listMaster(tx, row.plan.clientId),
    };
  });
}

async function findPlan(tx: Tx, planId: string) {
  const [plan] = await tx.select().from(contentPlans).where(eq(contentPlans.id, planId));
  if (!plan) throw new AppError("NOT_FOUND", "Plan tidak ditemukan.");
  return plan;
}

export function createPlan(session: Session, clientId: string, values: PlanInput) {
  assertCan(session, "plan.write", clientId);
  return rlsDb(session.claims).tx(async (tx) => {
    const [plan] = await tx.insert(contentPlans).values({ ...values, clientId }).returning({ id: contentPlans.id });
    await logActivity(tx, { clientId, actorId: session.userId, entityType: "content_plan", entityId: plan.id, action: "plan_created" });
    return plan;
  });
}

export function updatePlan(session: Session, planId: string, values: PlanInput) {
  return rlsDb(session.claims).tx(async (tx) => {
    const plan = await findPlan(tx, planId);
    assertCan(session, "plan.write", plan.clientId);
    await tx.update(contentPlans).set(values).where(eq(contentPlans.id, planId));
  });
}

export function sendPlan(session: Session, planId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const plan = await findPlan(tx, planId);
    assertCan(session, "plan.send", plan.clientId);
    const sent = await submitDraftItems(tx, session, planId);
    if (sent === 0) throw new AppError("CONFLICT", "Tidak ada konten draft untuk dikirim.");
    await tx.update(contentPlans).set({ status: "sent", sentAt: plan.sentAt ?? new Date() }).where(eq(contentPlans.id, planId));
    await logActivity(tx, { clientId: plan.clientId, actorId: session.userId, entityType: "content_plan", entityId: planId, action: "plan_sent", meta: { items: sent } });
    await notifyMembers(tx, plan.clientId, "plan_sent", { title: `${sent} brief menunggu review: ${plan.title}`, planId });
    return { sent };
  });
}

/** Salin plan beserta konten (kecuali yang dibatalkan), tanggal digeser mengikuti periode baru. */
export function duplicatePlan(session: Session, planId: string, title: string, periodStart: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const plan = await findPlan(tx, planId);
    assertCan(session, "plan.write", plan.clientId);
    const shift = daysBetween(plan.periodStart, periodStart);
    const [copy] = await tx
      .insert(contentPlans)
      .values({
        clientId: plan.clientId, title, periodStart,
        periodEnd: addDays(plan.periodEnd, shift), summaryNotes: plan.summaryNotes,
      })
      .returning({ id: contentPlans.id });
    const items = await tx.select().from(contentItems).where(and(eq(contentItems.planId, planId), ne(contentItems.status, "dibatalkan")));
    for (const item of items) {
      // Zona waktu Indonesia tidak punya DST, jadi menggeser per 24 jam aman.
      await copyItem(tx, session, item, { planId: copy.id, scheduledAt: new Date(item.scheduledAt.getTime() + shift * 86_400_000) });
    }
    await logActivity(tx, { clientId: plan.clientId, actorId: session.userId, entityType: "content_plan", entityId: copy.id, action: "plan_created", meta: { copiedFrom: planId } });
    return copy;
  });
}

export function saveShootDay(session: Session, input: ShootDayInput) {
  return rlsDb(session.claims).tx(async (tx) => {
    const plan = await findPlan(tx, input.planId);
    assertCan(session, "plan.write", plan.clientId);
    const values = { date: input.date, title: input.title, notes: input.notes, checklist: input.checklist };
    let id = input.shootDayId;
    if (id) {
      const updated = await tx
        .update(shootDays)
        .set(values)
        .where(and(eq(shootDays.id, id), eq(shootDays.planId, input.planId)))
        .returning({ id: shootDays.id });
      if (!updated.length) throw new AppError("NOT_FOUND", "Jadwal syuting tidak ditemukan.");
      await tx.delete(shootDayItems).where(eq(shootDayItems.shootDayId, id));
    } else {
      const [created] = await tx
        .insert(shootDays)
        .values({ ...values, planId: input.planId, clientId: plan.clientId })
        .returning({ id: shootDays.id });
      id = created.id;
    }
    if (input.itemIds.length) {
      // Hanya item dari plan yang sama.
      const valid = await tx
        .select({ id: contentItems.id })
        .from(contentItems)
        .where(and(eq(contentItems.planId, input.planId), inArray(contentItems.id, input.itemIds)));
      if (valid.length) await tx.insert(shootDayItems).values(valid.map((v) => ({ shootDayId: id!, itemId: v.id })));
    }
  });
}

export function deleteShootDay(session: Session, shootDayId: string) {
  assertCan(session, "plan.write");
  return rlsDb(session.claims).tx(async (tx) => {
    await tx.delete(shootDays).where(eq(shootDays.id, shootDayId));
  });
}
