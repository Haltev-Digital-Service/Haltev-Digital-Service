// Data DUMMY mengikuti contoh Bestkids di PRD. Hanya judul pertama yang berasal dari PRD;
// judul dan isi lain sengaja diberi label "Contoh".
import { eq, isNull } from "drizzle-orm";
import { createClientRecord } from "../../features/clients/service";
import { addMaster, createItem, getMaster } from "../../features/content-items/service";
import type { ItemInput } from "../../features/content-items/schemas";
import { createPlan, saveShootDay, sendPlan } from "../../features/content-plans/service";
import type { Session } from "../../lib/auth";
import { adminDb } from "../client";
import { clientMembers, clients, contentPillars, funnelStages, profiles } from "../schema";

const PILLARS = ["Education", "Community", "Trust", "Engagement", "Product"];
// Dua tahap pertama dari PRD; tiga sisanya asumsi (model awareness umum) — ubah di Pengaturan.
const FUNNEL = ["Unaware", "Problem Aware", "Solution Aware", "Product Aware", "Most Aware"];

export async function seedDemo(users: { adminId: string; ownerId: string; staffId: string }) {
  const db = adminDb();
  await db.update(profiles).set({ isHaltevAdmin: true, fullName: "Admin Haltev" }).where(eq(profiles.id, users.adminId));
  await db.update(profiles).set({ fullName: "Owner Bestkids" }).where(eq(profiles.id, users.ownerId));
  await db.update(profiles).set({ fullName: "Staf Bestkids" }).where(eq(profiles.id, users.staffId));

  const admin: Session = {
    userId: users.adminId,
    email: "admin@haltev.test",
    fullName: "Admin Haltev",
    isAdmin: true,
    membership: null,
    claims: { sub: users.adminId, role: "authenticated" },
  };

  const existingPillars = await db.select().from(contentPillars).where(isNull(contentPillars.clientId));
  for (const name of PILLARS) if (!existingPillars.some((p) => p.name === name)) await addMaster(admin, "pillar", name);
  const existingFunnel = await db.select().from(funnelStages).where(isNull(funnelStages.clientId));
  for (const name of FUNNEL) if (!existingFunnel.some((p) => p.name === name)) await addMaster(admin, "funnel", name);

  const [already] = await db.select().from(clients).where(eq(clients.slug, "bestkids"));
  if (already) return { skipped: true };

  const { id: clientId } = await createClientRecord(admin, {
    name: "Bestkids", contactName: "", contactEmail: "", contactPhone: "", timezone: "Asia/Jakarta",
  });
  await db.insert(clientMembers).values([
    { clientId, userId: users.ownerId, role: "owner" },
    { clientId, userId: users.staffId, role: "staff" },
  ]);

  const { id: planId } = await createPlan(admin, clientId, {
    title: "Bestkids · 23 Nov – 21 Des",
    periodStart: "2026-11-23",
    periodEnd: "2026-12-21",
    summaryNotes:
      "- Teks di visual dan caption full English\n- Jadwal tayang 18.30 atau 19.00, Senin–Kamis dan Sabtu\n- Jumat dikosongkan untuk Reels progres anak",
  });

  const master = await getMaster(admin, clientId);
  const pillar = (name: string) => master.pillars.find((p) => p.name === name)!.id;
  const base = {
    kind: "haltev", platforms: ["instagram", "facebook"], funnelStageId: master.funnelStages[0].id,
    productionStatus: "belum_dibuat", caption: "", clientNote: "", series: "", companionContent: "",
    neededAssets: "", assetProvider: null, moveReason: "",
  } satisfies Partial<ItemInput>;

  // 16 konten Haltev (Senin–Kamis & Sabtu) + 4 Slot Client (Jumat) = 20.
  const dates = [
    "11-23", "11-24", "11-25", "11-26", "11-28", "11-30", "12-01", "12-02",
    "12-03", "12-05", "12-07", "12-08", "12-09", "12-10", "12-12", "12-14",
  ];
  const mix = [
    ...Array<string>(10).fill("Education"), ...Array<string>(3).fill("Trust"),
    ...Array<string>(2).fill("Engagement"), "Product",
  ];
  const formats = ["static", "carousel", "reels", "story"] as const;
  const ids: string[] = [];
  for (const [i, date] of dates.entries()) {
    const first = i === 0;
    const { id } = await createItem(admin, planId, {
      ...base,
      date: `2026-${date}`,
      time: i % 2 ? "18:30" : "19:00",
      title: first ? "Same 4 Letters, 5 Different Sounds" : `Contoh konten ${mix[i]} ${i + 1}`,
      format: formats[i % formats.length],
      pillarId: pillar(mix[i]),
      series: first ? "Reading Decoded" : "",
      visualDescription: first ? "Huruf OUGH di atas mesin gumball, lima kapsul." : "Deskripsi visual contoh.",
    });
    ids.push(id);
  }
  for (const [i, date] of ["11-27", "12-04", "12-11", "12-18"].entries()) {
    await createItem(admin, planId, {
      ...base,
      kind: "client_slot",
      date: `2026-${date}`,
      time: "19:00",
      title: `Slot Reels progres anak ${i + 1}`,
      format: "reels",
      pillarId: pillar("Community"),
      visualDescription: "Video progres anak dari tim Bestkids.",
      neededAssets: "Video progres anak",
      assetProvider: "client",
    });
  }

  await saveShootDay(admin, {
    planId,
    date: "2026-11-28",
    title: "Contoh sesi syuting",
    notes: "",
    checklist: ["Izin orang tua untuk wajah anak", "Safe zone 1080×1920", "Musik berlisensi"].map((label) => ({ label, done: false })),
    itemIds: [ids[2]],
  });
  await sendPlan(admin, planId);
  return { skipped: false };
}
