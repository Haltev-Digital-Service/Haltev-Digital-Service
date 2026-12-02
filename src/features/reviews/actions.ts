"use server";

import { runAction } from "@/lib/action";
import { approveSchema, requestRevisionSchema, undoSchema } from "./schemas";
import * as service from "./service";

export async function approveAction(input: unknown) {
  return runAction(approveSchema, input, (s, d) => service.approve(s, d.items));
}
export async function requestRevisionAction(input: unknown) {
  return runAction(requestRevisionSchema, input, (s, d) =>
    service.requestRevision(s, { itemId: d.itemId, versionId: d.versionId }, d.comment),
  );
}
export async function undoApprovalAction(input: unknown) {
  return runAction(undoSchema, input, (s, d) => service.undoApproval(s, d.decisionIds));
}
