"use server";

import { runAction } from "@/lib/action";
import { AppError } from "@/lib/errors";
import { env } from "@/lib/env";
import { supabaseAuthAdmin, supabaseServer } from "@/lib/supabase/server";
import {
  acceptSchema, createClientSchema, invitationIdSchema, inviteSchema, memberIdSchema, updateClientSchema,
} from "./schemas";
import * as service from "./service";

export async function createClientAction(input: unknown) {
  return runAction(createClientSchema, input, (s, d) => service.createClientRecord(s, d));
}
export async function updateClientAction(input: unknown) {
  return runAction(updateClientSchema, input, (s, d) => service.updateClient(s, d.clientId, d.values));
}

export async function inviteMemberAction(input: unknown) {
  return runAction(inviteSchema, input, async (session, d) => {
    // Izin diperiksa di service SEBELUM service role dipakai.
    const { token } = await service.createInvitation(session, d.clientId, d.email, d.role);
    const base = env().NEXT_PUBLIC_APP_URL;
    const { error } = await supabaseAuthAdmin().inviteUserByEmail(d.email, {
      redirectTo: `${base}/auth/callback?next=/invite/${token}`,
    });
    if (error) console.warn("Email undangan gagal:", error.message);
    // Tautan tetap diberikan: hanya bisa dipakai oleh akun dengan email yang diundang.
    return { link: `${base}/invite/${token}`, emailSent: !error };
  });
}

export async function revokeInvitationAction(input: unknown) {
  return runAction(invitationIdSchema, input, (s, d) => service.revokeInvitation(s, d.invitationId));
}
export async function removeMemberAction(input: unknown) {
  return runAction(memberIdSchema, input, (s, d) => service.removeMember(s, d.memberId));
}

export async function acceptInvitationAction(input: unknown) {
  return runAction(acceptSchema, input, async (session, d) => {
    if (!(await service.getInvitation(session, d.token))) {
      throw new AppError("NOT_FOUND", "Undangan tidak berlaku atau bukan untuk email ini.");
    }
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.updateUser({ password: d.password, data: { full_name: d.fullName } });
    if (error && error.code !== "same_password") throw new AppError("VALIDATION", error.message);
    await service.acceptInvitation(session, d.token, d.fullName);
  });
}
