import "server-only";
import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { rlsDb, type DecodedJwt } from "@/db/client";
import { clientMembers, clients, profiles } from "@/db/schema";
import type { MemberRole } from "./constants";
import { supabaseServer } from "./supabase/server";

export type Session = {
  userId: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
  membership: { clientId: string; role: MemberRole; clientName: string; timezone: string } | null;
  claims: DecodedJwt;
};

export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const claims = data.claims as unknown as DecodedJwt;
  return loadSession(claims);
});

export async function loadSession(claims: DecodedJwt): Promise<Session | null> {
  return rlsDb(claims).tx(async (tx) => {
    const [profile] = await tx.select().from(profiles).where(eq(profiles.id, claims.sub));
    if (!profile) return null;
    const [membership] = await tx
      .select({
        clientId: clientMembers.clientId,
        role: clientMembers.role,
        clientName: clients.name,
        timezone: clients.timezone,
      })
      .from(clientMembers)
      .innerJoin(clients, eq(clients.id, clientMembers.clientId))
      .where(eq(clientMembers.userId, claims.sub));
    return {
      userId: profile.id,
      email: profile.email,
      fullName: profile.fullName || profile.email,
      isAdmin: profile.isHaltevAdmin,
      membership: membership ?? null,
      claims,
    };
  });
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireAdmin(): Promise<Session> {
  const session = await requireSession();
  if (!session.isAdmin) redirect("/");
  return session;
}

export type MemberSession = Session & { membership: NonNullable<Session["membership"]> };

export async function requireMember(): Promise<MemberSession> {
  const session = await requireSession();
  if (!session.membership) redirect("/");
  return session as MemberSession;
}

/** Parameter URL yang bukan UUID langsung 404 (hindari error database). */
export function assertUuid(value: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) notFound();
  return value;
}
