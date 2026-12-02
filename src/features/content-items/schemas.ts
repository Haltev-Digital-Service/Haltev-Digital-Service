import { z } from "zod";
import { ASSET_PROVIDERS, FORMATS, ITEM_KINDS, PLATFORMS, PRODUCTION_STATUSES } from "../../lib/constants";

const optionalText = z.string().trim().max(5000);

export const itemSchema = z.object({
  kind: z.enum(ITEM_KINDS),
  date: z.iso.date("Isi tanggal tayang"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Isi jam tayang"),
  title: z.string().trim().min(1, "Judul wajib diisi").max(200),
  format: z.enum(FORMATS, "Pilih format"),
  platforms: z.array(z.enum(PLATFORMS)).min(1, "Pilih minimal satu platform"),
  pillarId: z.uuid("Pilih pilar"),
  funnelStageId: z.uuid("Pilih tahap funnel"),
  productionStatus: z.enum(PRODUCTION_STATUSES),
  visualDescription: z.string().trim().min(1, "Deskripsi visual wajib diisi").max(5000),
  caption: optionalText,
  clientNote: optionalText,
  series: optionalText,
  companionContent: optionalText,
  neededAssets: optionalText,
  assetProvider: z.enum(ASSET_PROVIDERS).nullable(),
  moveReason: optionalText,
});
export type ItemInput = z.infer<typeof itemSchema>;

export const masterSchema = z.object({
  type: z.enum(["pillar", "funnel"]),
  name: z.string().trim().min(1, "Nama wajib diisi").max(60),
});
export const deleteMasterSchema = z.object({ type: z.enum(["pillar", "funnel"]), id: z.uuid() });

export const itemIdSchema = z.object({ itemId: z.uuid() });
export const cancelSchema = z.object({ itemId: z.uuid(), reason: z.string().trim().min(1, "Alasan wajib diisi").max(500) });
export const createItemSchema = z.object({ planId: z.uuid(), values: itemSchema });
export const updateItemSchema = z.object({ itemId: z.uuid(), values: itemSchema });
export const productionSchema = z.object({ itemId: z.uuid(), productionStatus: z.enum(PRODUCTION_STATUSES) });
