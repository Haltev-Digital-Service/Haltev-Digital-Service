import "server-only";
import { eq, sql } from "drizzle-orm";
import { rlsDb, type Tx } from "@/db/client";
import { contentItems, reviewDecisions } from "@/db/schema";
import { nextStatus } from "@/features/content-items/machine";
import type { Session } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { assertCan, roleFor } from "@/lib/permissions";

type Target = { itemId: string; versionId: string };

/** Insert keputusan; trigger database memvalidasi versi lalu mengubah status. */
async function decide(tx: Tx, session: Session, target: Target, decision: "approve" | "revise", comment?: string) {
  const [item] = await tx.select().from(contentItems).where(eq(contentItems.id, target.itemId));
  if (!item) throw new AppError("NOT_FOUND", "Konten tidak ditemukan.");
  assertCan(session, "review.decide", item.clientId);
  nextStatus(item.status, decision === "approve" ? "APPROVE_BRIEF" : "REVISE_BRIEF", roleFor(session, item.clientId));
  const [row] = await tx
    .insert(reviewDecisions)
    .values({ ...target, clientId: item.clientId, stage: "brief", decision, comment, decidedBy: session.userId })
    .returning({ id: reviewDecisions.id });
  return row.id;
}

/** Bulk approve: satu transaksi, keputusan tetap tercatat per item (PRD §6.2 C6). */
export function approve(session: Session, targets: Target[]) {
  return rlsDb(session.claims).tx(async (tx) => {
    const decisionIds: string[] = [];
    for (const target of targets) decisionIds.push(await decide(tx, session, target, "approve"));
    return { decisionIds };
  });
}

export function requestRevision(session: Session, target: Target, comment: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    await decide(tx, session, target, "revise", comment);
  });
}

export function undoApproval(session: Session, decisionIds: string[]) {
  return rlsDb(session.claims).tx(async (tx) => {
    for (const id of decisionIds) await tx.execute(sql`select public.undo_approval(${id}::uuid)`);
  });
}
