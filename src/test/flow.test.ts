import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { rlsDb, rowsOf, type Db } from "@/db/client";
import * as t from "@/db/schema";
import * as clientService from "@/features/clients/service";
import * as commentService from "@/features/comments/service";
import * as itemService from "@/features/content-items/service";
import type { ItemInput } from "@/features/content-items/schemas";
import * as planService from "@/features/content-plans/service";
import { listNotifications, markRead } from "@/features/notifications/service";
import * as reviewService from "@/features/reviews/service";
import { loadSession, type Session } from "@/lib/auth";
import { toAppError } from "@/lib/errors";
import { createTestDb } from "./db";

let db: Db;
let admin: Session, owner: Session, staff: Session, outsider: Session;
let clientId: string, planId: string, itemA: string, itemB: string;
let values: ItemInput;

async function makeUser(email: string, isAdmin = false) {
  const result = await db.execute(sql`insert into auth.users (email) values (${email}) returning id`);
  const [{ id }] = rowsOf<{ id: string }>(result);
  if (isAdmin) await db.update(t.profiles).set({ isHaltevAdmin: true }).where(eq(t.profiles.id, id));
  return id;
}
const session = async (id: string) => (await loadSession({ sub: id, role: "authenticated" }))!;
const refresh = async (s: Session) => session(s.userId);
const detail = async (s: Session, id: string) => (await itemService.getItemDetail(s, id))!;
const target = async (id: string) => {
  const d = await detail(admin, id);
  return { itemId: id, versionId: d.versions[0].id };
};
const code = async (p: Promise<unknown>) => p.then(() => "OK", (e) => toAppError(e).code);

beforeAll(async () => {
  ({ db } = await createTestDb());
  const adminId = await makeUser("admin@test.id", true);
  const ownerId = await makeUser("owner@test.id");
  const staffId = await makeUser("staff@test.id");
  const outsiderId = await makeUser("other@test.id");
  admin = await session(adminId);

  clientId = (await clientService.createClientRecord(admin, {
    name: "Bestkids", contactName: "", contactEmail: "", contactPhone: "", timezone: "Asia/Jakarta",
  })).id;
  const otherId = (await clientService.createClientRecord(admin, {
    name: "Lain", contactName: "", contactEmail: "", contactPhone: "", timezone: "Asia/Jakarta",
  })).id;

  // Alur undangan penuh untuk Owner; Owner lalu mengundang Staf.
  const ownerInvite = await clientService.createInvitation(admin, clientId, "owner@test.id", "owner");
  await clientService.acceptInvitation(await session(ownerId), ownerInvite.token, "Olivia Owner");
  owner = await session(ownerId);
  const staffInvite = await clientService.createInvitation(owner, clientId, "staff@test.id", "staff");
  await clientService.acceptInvitation(await session(staffId), staffInvite.token, "Sam Staf");
  staff = await session(staffId);
  await db.insert(t.clientMembers).values({ clientId: otherId, userId: outsiderId, role: "owner" });
  outsider = await session(outsiderId);

  await itemService.addMaster(admin, "pillar", "Education");
  await itemService.addMaster(admin, "funnel", "Unaware");
  const master = await itemService.getMaster(admin);

  planId = (await planService.createPlan(admin, clientId, {
    title: "Desember", periodStart: "2026-11-23", periodEnd: "2026-12-21", summaryNotes: "",
  })).id;
  values = {
    kind: "haltev", date: "2026-11-23", time: "19:00", title: "Same 4 Letters", format: "static",
    platforms: ["instagram"], pillarId: master.pillars[0].id, funnelStageId: master.funnelStages[0].id,
    productionStatus: "belum_dibuat", visualDescription: "OUGH", caption: "Halo", clientNote: "",
    series: "", companionContent: "", neededAssets: "", assetProvider: null, moveReason: "",
  };
  itemA = (await itemService.createItem(admin, planId, values)).id;
  itemB = (await itemService.createItem(admin, planId, { ...values, date: "2026-11-24", title: "Kedua" })).id;
});

describe("isolasi dan visibilitas", () => {
  it("undangan memberi peran yang benar", () => {
    expect(owner.membership?.role).toBe("owner");
    expect(staff.membership?.role).toBe("staff");
    expect(owner.fullName).toBe("Olivia Owner");
  });

  it("plan dan item draft tidak terlihat client", async () => {
    expect(await planService.getPlanDetail(owner, planId)).toBeNull();
    expect(await itemService.getItemDetail(owner, itemA)).toBeNull();
  });

  it("jam disimpan UTC sesuai zona waktu client", async () => {
    expect((await detail(admin, itemA)).item.scheduledAt.toISOString()).toBe("2026-11-23T12:00:00.000Z");
  });

  it("kirim plan: item menunggu review, Owner dan Staf diberi tahu", async () => {
    expect(await planService.sendPlan(admin, planId)).toEqual({ sent: 2 });
    expect((await detail(owner, itemA)).item.status).toBe("menunggu_review_brief");
    expect((await listNotifications(owner)).unread).toBeGreaterThan(0);
    expect((await listNotifications(staff)).unread).toBeGreaterThan(0);
  });

  it("client lain tidak bisa melihat apa pun", async () => {
    expect(await planService.getPlanDetail(outsider, planId)).toBeNull();
    expect(await itemService.getItemDetail(outsider, itemA)).toBeNull();
    expect(await clientService.getClient(outsider, clientId)).toBeNull();
    expect((await listNotifications(outsider)).items).toHaveLength(0);
  });
});

describe("hak akses", () => {
  it("Staf dan Admin tidak bisa approve", async () => {
    const tg = await target(itemA);
    expect(await code(reviewService.approve(staff, [tg]))).toBe("FORBIDDEN");
    expect(await code(reviewService.approve(admin, [tg]))).toBe("FORBIDDEN");
  });

  it("RLS menolak keputusan dari Staf walau pemeriksaan kode dilewati", async () => {
    const tg = await target(itemA);
    const insert = rlsDb(staff.claims).tx((tx) =>
      tx.insert(t.reviewDecisions).values({ ...tg, clientId, stage: "brief", decision: "approve", decidedBy: staff.userId }),
    );
    expect(await code(insert)).toBe("FORBIDDEN");
    expect((await detail(admin, itemA)).item.status).toBe("menunggu_review_brief");
  });

  it("Owner client tidak bisa mengubah item langsung", async () => {
    await rlsDb(owner.claims).tx((tx) => tx.update(t.contentItems).set({ status: "terjadwal" }).where(eq(t.contentItems.id, itemA)));
    expect((await detail(admin, itemA)).item.status).toBe("menunggu_review_brief");
  });

  it("user tidak bisa menjadikan dirinya admin", async () => {
    const hack = rlsDb(owner.claims).tx((tx) =>
      tx.update(t.profiles).set({ isHaltevAdmin: true }).where(eq(t.profiles.id, owner.userId)),
    );
    expect(await code(hack)).toBe("FORBIDDEN");
  });

  it("Owner hanya boleh mengundang Staf", async () => {
    expect(await code((async () => clientService.createInvitation(owner, clientId, "x@test.id", "owner"))())).toBe("FORBIDDEN");
  });

  it("jejak aktivitas tidak bisa dipalsukan client", async () => {
    const forge = rlsDb(owner.claims).tx((tx) =>
      tx.insert(t.activityLogs).values({ clientId, actorId: owner.userId, entityType: "content_item", entityId: itemA, action: "brief_approved" }),
    );
    expect(await code(forge)).toBe("FORBIDDEN");
  });
});

describe("siklus review brief", () => {
  it("minta revisi mencatat komentar dan memberi tahu admin", async () => {
    await reviewService.requestRevision(owner, await target(itemA), "Ganti warna");
    const d = await detail(admin, itemA);
    expect(d.item.status).toBe("revisi_brief");
    expect(d.comments.map((c) => [c.kind, c.body])).toContainEqual(["revision", "Ganti warna"]);
    expect((await listNotifications(admin)).items[0].type).toBe("brief_revision_requested");
  });

  it("revisi wajib komentar (constraint database)", async () => {
    const tg = await target(itemB);
    const insert = rlsDb(owner.claims).tx((tx) =>
      tx.insert(t.reviewDecisions).values({ ...tg, clientId, stage: "brief", decision: "revise", comment: "  ", decidedBy: owner.userId }),
    );
    await expect(insert).rejects.toThrow();
  });

  it("client tidak melihat revisi yang belum dikirim", async () => {
    await itemService.updateItem(admin, itemA, { ...values, title: "Judul baru" });
    expect((await detail(owner, itemA)).item.title).toBe("Same 4 Letters");
    expect((await detail(admin, itemA)).item.title).toBe("Judul baru");
  });

  it("kirim ulang membuat versi 2 bertanda berubah", async () => {
    await itemService.submitItem(admin, itemA);
    const d = await detail(owner, itemA);
    expect(d.item).toMatchObject({ status: "menunggu_review_brief", currentBriefVersion: 2, changedSinceReview: true, title: "Judul baru" });
    expect(d.versions).toHaveLength(2);
  });

  it("approve versi lama ditolak", async () => {
    const d = await detail(owner, itemA);
    const old = d.versions.find((v) => v.version === 1)!;
    expect(await code(reviewService.approve(owner, [{ itemId: itemA, versionId: old.id }]))).toBe("CONFLICT");
  });

  it("bulk approve lalu urungkan", async () => {
    const { decisionIds } = await reviewService.approve(owner, [await target(itemA), await target(itemB)]);
    expect(decisionIds).toHaveLength(2);
    expect((await detail(owner, itemA)).item).toMatchObject({ status: "brief_disetujui", changedSinceReview: false });
    await reviewService.undoApproval(owner, [decisionIds[0]]);
    expect((await detail(owner, itemA)).item).toMatchObject({ status: "menunggu_review_brief", changedSinceReview: true });
    expect((await detail(owner, itemA)).decisions.filter((x) => x.decision.length && x.decision === "approve")).toHaveLength(0);
    expect(await code(reviewService.undoApproval(owner, [decisionIds[0]]))).toBe("CONFLICT");
    expect(await code(reviewService.undoApproval(staff, [decisionIds[1]]))).toBe("CONFLICT");
    await reviewService.approve(owner, [await target(itemA)]);
  });

  it("mengubah tanggal item yang disetujui: wajib alasan, lalu review ulang", async () => {
    const moved = { ...values, title: "Judul baru", date: "2026-11-30" };
    expect(await code(itemService.updateItem(admin, itemA, moved))).toBe("VALIDATION");
    expect(await itemService.updateItem(admin, itemA, { ...moved, moveReason: "Libur" })).toEqual({ needsReview: true });
    expect((await detail(owner, itemA)).item).toMatchObject({
      status: "menunggu_review_brief", movedFromDate: "2026-11-23", moveReason: "Libur", changedSinceReview: true,
    });
  });

  it("mengubah status produksi saja tidak mengulang review", async () => {
    const d = await detail(admin, itemB);
    expect(d.item.status).toBe("brief_disetujui");
    const result = await itemService.updateItem(admin, itemB, {
      ...values, date: "2026-11-24", title: "Kedua", productionStatus: "editing",
    });
    expect(result).toEqual({ needsReview: false });
    expect((await detail(admin, itemB)).item.status).toBe("brief_disetujui");
  });

  it("produksi dan pembatalan mengikuti state machine", async () => {
    await itemService.startProduction(admin, itemB);
    expect(await code(itemService.startProduction(admin, itemB))).toBe("CONFLICT");
    await itemService.cancelItem(admin, itemB, "Batal");
    expect((await detail(owner, itemB)).item.status).toBe("dibatalkan");
  });
});

describe("komentar, notifikasi, duplikasi", () => {
  it("komentar Staf memberi tahu admin dan Owner, bukan dirinya", async () => {
    const before = (await listNotifications(staff)).unread;
    await commentService.addComment(staff, { itemId: itemA, body: "Cek" });
    expect((await listNotifications(staff)).unread).toBe(before);
    expect((await listNotifications(owner)).items[0].type).toBe("comment");
    expect((await listNotifications(admin)).items[0].type).toBe("comment");
  });

  it("komentar pada plan dan penolakan lintas client", async () => {
    await commentService.addComment(owner, { planId, body: "Jadwal syuting?" });
    expect(await code(commentService.addComment(outsider, { itemId: itemA, body: "x" }))).toBe("NOT_FOUND");
  });

  it("tandai dibaca", async () => {
    await markRead(owner, []);
    expect((await listNotifications(await refresh(owner))).unread).toBe(0);
  });

  it("jadwal syuting terhubung ke item", async () => {
    await planService.saveShootDay(admin, {
      planId, date: "2026-11-25", title: "Hari 1", notes: "", checklist: [{ label: "Izin", done: false }], itemIds: [itemA],
    });
    expect((await planService.getPlanDetail(owner, planId))!.shootDays[0].itemIds).toEqual([itemA]);
  });

  it("duplikasi plan menggeser tanggal dan jadi draft", async () => {
    const copy = await planService.duplicatePlan(admin, planId, "Januari", "2026-12-23");
    const d = (await planService.getPlanDetail(admin, copy.id))!;
    expect(d.plan.periodEnd).toBe("2027-01-20");
    expect(d.items).toHaveLength(1);
    expect(d.items[0]).toMatchObject({ status: "draft" });
    expect(await planService.getPlanDetail(owner, copy.id)).toBeNull();
  });

  it("ringkasan client menghitung item menunggu review", async () => {
    const list = await clientService.listClientsOverview(admin);
    expect(list.find((c) => c.id === clientId)?.waitingReview).toBe(1);
  });
});
