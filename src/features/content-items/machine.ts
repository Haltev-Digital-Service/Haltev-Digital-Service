import { ITEM_STATUSES, type ItemStatus, type Role } from "../../lib/constants";
import { AppError } from "../../lib/errors";

type Actor = Role | "system";
type Transition = { from: readonly ItemStatus[]; to: ItemStatus; by: readonly Actor[] };

/** ARCHITECTURE §9.1. Satu-satunya daftar perubahan status yang sah. */
export const TRANSITIONS = {
  SUBMIT_BRIEF: { from: ["draft", "revisi_brief"], to: "menunggu_review_brief", by: ["admin"] },
  APPROVE_BRIEF: { from: ["menunggu_review_brief"], to: "brief_disetujui", by: ["owner"] },
  REVISE_BRIEF: { from: ["menunggu_review_brief"], to: "revisi_brief", by: ["owner"] },
  START_PRODUCTION: { from: ["brief_disetujui"], to: "produksi", by: ["system", "admin"] },
  SUBMIT_PREVIEW: { from: ["produksi", "revisi_preview"], to: "menunggu_review_preview", by: ["admin"] },
  APPROVE_PREVIEW: { from: ["menunggu_review_preview"], to: "terjadwal", by: ["owner"] },
  REVISE_PREVIEW: { from: ["menunggu_review_preview"], to: "revisi_preview", by: ["owner"] },
  PUBLISHED: { from: ["terjadwal", "perlu_posting_manual"], to: "tayang", by: ["system", "admin"] },
  NEEDS_MANUAL: { from: ["terjadwal"], to: "perlu_posting_manual", by: ["system"] },
  PUBLISH_FAILED: { from: ["terjadwal"], to: "gagal_publish", by: ["system"] },
  RESCHEDULE: { from: ["gagal_publish", "terlewat"], to: "terjadwal", by: ["admin"] },
  MISSED: {
    from: ["menunggu_review_brief", "revisi_brief", "brief_disetujui", "produksi", "menunggu_review_preview", "revisi_preview"],
    to: "terlewat",
    by: ["system"],
  },
  CANCEL: { from: ITEM_STATUSES.filter((s) => s !== "tayang" && s !== "dibatalkan"), to: "dibatalkan", by: ["admin"] },
} as const satisfies Record<string, Transition>;

export type ItemEvent = keyof typeof TRANSITIONS;

export function canTransition(status: ItemStatus, event: ItemEvent, actor: Actor | null): boolean {
  const t: Transition = TRANSITIONS[event];
  return actor !== null && t.from.includes(status) && t.by.includes(actor);
}

export function nextStatus(status: ItemStatus, event: ItemEvent, actor: Actor | null): ItemStatus {
  const t: Transition = TRANSITIONS[event];
  if (actor === null || !t.by.includes(actor)) {
    throw new AppError("FORBIDDEN", "Anda tidak punya akses untuk aksi ini.");
  }
  if (!t.from.includes(status)) {
    throw new AppError("CONFLICT", "Status konten sudah berubah. Muat ulang halaman.");
  }
  return t.to;
}

/** Brief sudah disetujui (atau sudah melewati tahap brief). */
export const BRIEF_APPROVED_STATUSES: readonly ItemStatus[] = [
  "brief_disetujui", "produksi", "menunggu_review_preview", "revisi_preview",
  "terjadwal", "tayang", "perlu_posting_manual", "gagal_publish",
];
