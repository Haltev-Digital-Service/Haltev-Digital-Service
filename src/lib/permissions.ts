import type { Role } from "./constants";
import { AppError } from "./errors";

/** Matriks hak akses PRD §4.2. */
const MATRIX = {
  "client.manage": ["admin"],
  "member.invite_owner": ["admin"],
  "member.invite_staff": ["admin", "owner"],
  "plan.write": ["admin"],
  "plan.send": ["admin"],
  "content.view": ["admin", "owner", "staff"],
  "comment.create": ["admin", "owner", "staff"],
  "review.decide": ["owner"],
  "master.manage": ["admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof MATRIX;

export function can(role: Role | null, permission: Permission): boolean {
  return role !== null && (MATRIX[permission] as readonly Role[]).includes(role);
}

type Actor = { isAdmin: boolean; membership: { clientId: string; role: "owner" | "staff" } | null };

/** Peran actor terhadap satu client; null bila bukan haknya. */
export function roleFor(actor: Actor, clientId?: string): Role | null {
  if (actor.isAdmin) return "admin";
  if (!actor.membership) return null;
  if (clientId && actor.membership.clientId !== clientId) return null;
  return actor.membership.role;
}

export function assertCan(actor: Actor, permission: Permission, clientId?: string): void {
  if (!can(roleFor(actor, clientId), permission)) {
    throw new AppError("FORBIDDEN", "Anda tidak punya akses untuk aksi ini.");
  }
}
