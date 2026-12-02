import { z } from "zod";

const target = { itemId: z.uuid(), versionId: z.uuid() };

export const approveSchema = z.object({ items: z.array(z.object(target)).min(1).max(100) });
export const requestRevisionSchema = z.object({
  ...target,
  comment: z.string().trim().min(1, "Komentar wajib diisi").max(3000),
});
export const undoSchema = z.object({ decisionIds: z.array(z.uuid()).min(1).max(100) });
