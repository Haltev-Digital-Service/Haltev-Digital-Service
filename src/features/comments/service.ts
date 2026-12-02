import "server-only";
import { eq } from "drizzle-orm";
import { rlsDb } from "@/db/client";
import { comments, contentItems, contentPlans } from "@/db/schema";
import type { Session } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import type { CommentInput } from "./schemas";

/** Notifikasi dan jejak aktivitas dibuat trigger database. */
export function addComment(session: Session, input: CommentInput) {
  return rlsDb(session.claims).tx(async (tx) => {
    const table = input.itemId ? contentItems : contentPlans;
    const [target] = await tx
      .select({ clientId: table.clientId })
      .from(table)
      .where(eq(table.id, (input.itemId ?? input.planId)!));
    if (!target) throw new AppError("NOT_FOUND", "Tidak ditemukan.");
    assertCan(session, "comment.create", target.clientId);
    await tx.insert(comments).values({
      clientId: target.clientId,
      itemId: input.itemId ?? null,
      planId: input.planId ?? null,
      authorId: session.userId,
      body: input.body,
    });
  });
}
