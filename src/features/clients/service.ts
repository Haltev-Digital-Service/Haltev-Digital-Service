import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { rlsDb, rowsOf } from "@/db/client";
import { clientMembers, clients, contentItems, contentPlans, invitations, profiles } from "@/db/schema";
import type { Session } from "@/lib/auth";
import type { MemberRole } from "@/lib/constants";
import { AppError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import type { ClientInput } from "./schemas";

export function listClientsOverview(session: Session) {
  assertCan(session, "client.manage");
  return rlsDb(session.claims).tx(async (tx) => {
    const list = await tx.select().from(clients).orderBy(asc(clients.name));
    const counts = await tx
      .select({ clientId: contentItems.clientId, status: contentItems.status, total: count() })
      .from(contentItems)
      .groupBy(contentItems.clientId, contentItems.status);
    const plans = await tx.select().from(contentPlans).where(eq(contentPlans.status, "sent")).orderBy(desc(contentPlans.periodStart));
    const of = (clientId: string, status: string) =>
      counts.find((c) => c.clientId === clientId && c.status === status)?.total ?? 0;
    return list.map((client) => ({
      ...client,
      activePlan: plans.find((p) => p.clientId === client.id) ?? null,
      waitingReview: of(client.id, "menunggu_review_brief"),
      needsRevision: of(client.id, "revisi_brief"),
    }));
  });
}

export function getClient(session: Session, clientId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const [client] = await tx.select().from(clients).where(eq(clients.id, clientId));
    return client ?? null;
  });
}

export function listTeam(session: Session, clientId: string) {
  return rlsDb(session.claims).tx(async (tx) => ({
    members: await tx
      .select({ id: clientMembers.id, role: clientMembers.role, userId: profiles.id, name: profiles.fullName, email: profiles.email })
      .from(clientMembers)
      .innerJoin(profiles, eq(profiles.id, clientMembers.userId))
      .where(eq(clientMembers.clientId, clientId))
      .orderBy(asc(clientMembers.role), asc(profiles.email)),
    pending: await tx
      .select({ id: invitations.id, email: invitations.email, role: invitations.role, expiresAt: invitations.expiresAt })
      .from(invitations)
      .where(and(eq(invitations.clientId, clientId), isNull(invitations.acceptedAt)))
      .orderBy(desc(invitations.createdAt)),
  }));
}

const slugify = (name: string) =>
  name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "client";

const blankToNull = (values: ClientInput) => ({
  name: values.name,
  timezone: values.timezone,
  contactName: values.contactName || null,
  contactEmail: values.contactEmail || null,
  contactPhone: values.contactPhone || null,
});

export function createClientRecord(session: Session, values: ClientInput) {
  assertCan(session, "client.manage");
  return rlsDb(session.claims).tx(async (tx) => {
    let slug = slugify(values.name);
    const [taken] = await tx.select({ id: clients.id }).from(clients).where(eq(clients.slug, slug));
    if (taken) slug = `${slug}-${randomUUID().slice(0, 4)}`;
    const [client] = await tx.insert(clients).values({ ...blankToNull(values), slug }).returning({ id: clients.id });
    return client;
  });
}

export function updateClient(session: Session, clientId: string, values: ClientInput) {
  assertCan(session, "client.manage");
  return rlsDb(session.claims).tx(async (tx) => {
    await tx.update(clients).set(blankToNull(values)).where(eq(clients.id, clientId));
  });
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Mengembalikan token mentah sekali saja; yang disimpan hanya hash-nya. */
export function createInvitation(session: Session, clientId: string, email: string, role: MemberRole) {
  assertCan(session, role === "owner" ? "member.invite_owner" : "member.invite_staff", clientId);
  return rlsDb(session.claims).tx(async (tx) => {
    const [existing] = await tx
      .select({ id: clientMembers.id })
      .from(clientMembers)
      .innerJoin(profiles, eq(profiles.id, clientMembers.userId))
      .where(and(eq(clientMembers.clientId, clientId), sql`lower(${profiles.email}) = ${email}`));
    if (existing) throw new AppError("CONFLICT", "Email ini sudah menjadi anggota.");

    // Undangan lama untuk email yang sama diganti.
    await tx.delete(invitations).where(and(eq(invitations.clientId, clientId), eq(invitations.email, email), isNull(invitations.acceptedAt)));
    const token = randomBytes(32).toString("base64url");
    await tx.insert(invitations).values({
      clientId, email, role,
      tokenHash: hashToken(token),
      invitedBy: session.userId,
      expiresAt: new Date(Date.now() + 7 * 86_400_000),
    });
    return { token };
  });
}

export function revokeInvitation(session: Session, invitationId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const deleted = await tx.delete(invitations).where(eq(invitations.id, invitationId)).returning({ id: invitations.id });
    if (!deleted.length) throw new AppError("FORBIDDEN", "Undangan tidak bisa dibatalkan.");
  });
}

export function removeMember(session: Session, memberId: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    // RLS: admin siapa saja; Owner hanya Staf client-nya.
    const deleted = await tx.delete(clientMembers).where(eq(clientMembers.id, memberId)).returning({ id: clientMembers.id });
    if (!deleted.length) throw new AppError("FORBIDDEN", "Anda tidak bisa menghapus anggota ini.");
  });
}

export function getInvitation(session: Session, token: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    const result = await tx.execute(sql`select client_name, email, role from public.get_invitation(${hashToken(token)})`);
    return rowsOf<{ client_name: string; email: string; role: MemberRole }>(result)[0] ?? null;
  });
}

export function acceptInvitation(session: Session, token: string, fullName: string) {
  return rlsDb(session.claims).tx(async (tx) => {
    await tx.execute(sql`select public.accept_invitation(${hashToken(token)})`);
    await tx.update(profiles).set({ fullName }).where(eq(profiles.id, session.userId));
  });
}
