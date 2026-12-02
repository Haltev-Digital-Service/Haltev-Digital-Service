import { sql } from "drizzle-orm";
import { boolean, foreignKey, index, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";
import { MEMBER_ROLES } from "../../lib/constants";
import { createdAt, id, isAdmin, policy } from "./helpers";

export const memberRole = pgEnum("member_role", MEMBER_ROLES);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(),
    email: text("email").notNull(),
    fullName: text("full_name").notNull().default(""),
    avatarUrl: text("avatar_url"),
    isHaltevAdmin: boolean("is_haltev_admin").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({ columns: [t.id], foreignColumns: [authUsers.id], name: "profiles_id_fk" }).onDelete("cascade"),
    policy.select("profiles_select", sql`public.can_view_profile(${t.id})`),
    // Kolom yang boleh diubah dibatasi lewat GRANT (lihat migrasi custom).
    policy.update("profiles_update_own", sql`${t.id} = auth.uid()`),
  ],
);

export const clients = pgTable(
  "clients",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    logoPath: text("logo_path"),
    contactName: text("contact_name"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    timezone: text("timezone").notNull().default("Asia/Jakarta"),
    status: text("status").notNull().default("active"),
    createdAt: createdAt(),
  },
  (t) => [
    policy.select("clients_select", sql`${isAdmin} or public.is_client_member(${t.id})`),
    policy.all("clients_admin_write", isAdmin),
  ],
);

export const clientMembers = pgTable(
  "client_members",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    // MVP: satu user client hanya anggota satu client (ARCHITECTURE §9.7).
    unique("client_members_user_unique").on(t.userId),
    index("client_members_client_idx").on(t.clientId),
    policy.select("client_members_select", sql`${isAdmin} or public.is_client_member(${t.clientId})`),
    policy.all("client_members_admin_write", isAdmin),
    policy.delete("client_members_owner_remove_staff", sql`public.is_client_owner(${t.clientId}) and ${t.role} = 'staff'`),
  ],
);

export const invitations = pgTable(
  "invitations",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: memberRole("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedBy: uuid("invited_by").references(() => profiles.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("invitations_client_idx").on(t.clientId),
    policy.select("invitations_select", sql`${isAdmin} or public.is_client_member(${t.clientId})`),
    policy.all("invitations_admin_write", isAdmin),
    policy.insert("invitations_owner_insert_staff", sql`public.is_client_owner(${t.clientId}) and ${t.role} = 'staff'`),
    policy.delete("invitations_owner_delete_staff", sql`public.is_client_owner(${t.clientId}) and ${t.role} = 'staff'`),
  ],
);
