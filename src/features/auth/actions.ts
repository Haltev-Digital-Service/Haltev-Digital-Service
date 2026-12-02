"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/lib/env";
import type { ActionResult } from "@/lib/errors";
import { safePath } from "@/lib/safe-path";
import { supabaseServer } from "@/lib/supabase/server";

const fail = (message: string): ActionResult<never> => ({ ok: false, error: { code: "VALIDATION", message } });

export async function signInAction(input: unknown): Promise<ActionResult<never>> {
  const parsed = z.object({ email: z.email(), password: z.string().min(1), next: z.string().optional() }).safeParse(input);
  if (!parsed.success) return fail("Isi email dan password.");
  const supabase = await supabaseServer();
  const { email, password } = parsed.data;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail("Email atau password salah.");
  redirect(safePath(parsed.data.next));
}

export async function magicLinkAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = z.object({ email: z.email(), next: z.string().optional() }).safeParse(input);
  if (!parsed.success) return fail("Isi email yang valid.");
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${env().NEXT_PUBLIC_APP_URL}/auth/callback?next=${encodeURIComponent(safePath(parsed.data.next))}`,
    },
  });
  // Pesan sama untuk email terdaftar maupun tidak.
  if (error) console.warn("Magic link:", error.message);
  return { ok: true, data: null };
}

export async function signOutAction() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/login");
}
