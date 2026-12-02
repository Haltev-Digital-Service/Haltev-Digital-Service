import { sql, type SQL } from "drizzle-orm";
import { timestamp, uuid } from "drizzle-orm/pg-core";
import { pgPolicy } from "drizzle-orm/pg-core";
import { authenticatedRole } from "drizzle-orm/supabase";

export const id = () => uuid("id").primaryKey().defaultRandom();
export const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const isAdmin = sql`public.is_haltev_admin()`;

export const policy = {
  select: (name: string, using: SQL) => pgPolicy(name, { for: "select", to: authenticatedRole, using }),
  insert: (name: string, withCheck: SQL) => pgPolicy(name, { for: "insert", to: authenticatedRole, withCheck }),
  update: (name: string, using: SQL) =>
    pgPolicy(name, { for: "update", to: authenticatedRole, using, withCheck: using }),
  delete: (name: string, using: SQL) => pgPolicy(name, { for: "delete", to: authenticatedRole, using }),
  all: (name: string, using: SQL) => pgPolicy(name, { for: "all", to: authenticatedRole, using, withCheck: using }),
};
