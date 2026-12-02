import { z } from "zod";
import { MEMBER_ROLES, TIMEZONES } from "../../lib/constants";

export const clientSchema = z.object({
  name: z.string().trim().min(1, "Nama brand wajib diisi").max(100),
  contactName: z.string().trim().max(100),
  contactEmail: z.union([z.literal(""), z.email("Email tidak valid")]),
  contactPhone: z.string().trim().max(30),
  timezone: z.enum(TIMEZONES),
});
export type ClientInput = z.infer<typeof clientSchema>;

export const createClientSchema = clientSchema;
export const updateClientSchema = z.object({ clientId: z.uuid(), values: clientSchema });
export const inviteSchema = z.object({
  clientId: z.uuid(),
  email: z.email("Email tidak valid").transform((v) => v.toLowerCase()),
  role: z.enum(MEMBER_ROLES),
});
export const memberIdSchema = z.object({ memberId: z.uuid() });
export const invitationIdSchema = z.object({ invitationId: z.uuid() });
export const acceptSchema = z.object({
  token: z.string().min(20).max(100),
  fullName: z.string().trim().min(1, "Nama wajib diisi").max(100),
  password: z.string().min(8, "Password minimal 8 karakter").max(72),
});
