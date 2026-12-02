import { z } from "zod";

const planFields = {
  title: z.string().trim().min(1, "Nama plan wajib diisi").max(150),
  periodStart: z.iso.date("Isi tanggal mulai"),
  periodEnd: z.iso.date("Isi tanggal selesai"),
  summaryNotes: z.string().trim().max(5000),
};
const endAfterStart = (v: { periodStart: string; periodEnd: string }) => v.periodEnd >= v.periodStart;
const periodError = { message: "Tanggal selesai harus setelah tanggal mulai", path: ["periodEnd"] };

export const planSchema = z.object(planFields).refine(endAfterStart, periodError);
export type PlanInput = z.infer<typeof planSchema>;

export const createPlanSchema = z.object({ clientId: z.uuid(), values: planSchema });
export const updatePlanSchema = z.object({ planId: z.uuid(), values: planSchema });
export const planIdSchema = z.object({ planId: z.uuid() });
export const duplicatePlanSchema = z.object({
  planId: z.uuid(),
  title: planFields.title,
  periodStart: planFields.periodStart,
});

export const shootDaySchema = z.object({
  planId: z.uuid(),
  shootDayId: z.uuid().optional(),
  date: z.iso.date("Isi tanggal syuting"),
  title: z.string().trim().min(1, "Judul sesi wajib diisi").max(150),
  notes: z.string().trim().max(3000),
  checklist: z.array(z.object({ label: z.string().trim().min(1).max(200), done: z.boolean() })).max(50),
  itemIds: z.array(z.uuid()).max(100),
});
export type ShootDayInput = z.infer<typeof shootDaySchema>;
export const deleteShootDaySchema = z.object({ shootDayId: z.uuid() });
