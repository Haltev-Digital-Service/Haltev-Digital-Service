import { z } from "zod";

export const commentSchema = z
  .object({
    itemId: z.uuid().optional(),
    planId: z.uuid().optional(),
    body: z.string().trim().min(1, "Komentar tidak boleh kosong").max(3000),
  })
  .refine((v) => Boolean(v.itemId) !== Boolean(v.planId), "Target komentar tidak valid");
export type CommentInput = z.infer<typeof commentSchema>;
