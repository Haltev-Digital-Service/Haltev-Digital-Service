import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT, PgTransaction } from "drizzle-orm/pg-core";
import type { ExtractTablesWithRelations } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Schema = typeof schema;
export type Db = PgDatabase<PgQueryResultHKT, Schema>;
export type Tx = PgTransaction<PgQueryResultHKT, Schema, ExtractTablesWithRelations<Schema>>;

// Disimpan di globalThis agar hot reload tidak membuka pool baru (dan agar test bisa menggantinya).
const globalForDb = globalThis as unknown as { __haltevDb?: Db };

function getDb(): Db {
  if (!globalForDb.__haltevDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum diisi");
    // prepare:false wajib untuk pooler mode transaksi (ARCHITECTURE §11).
    globalForDb.__haltevDb = drizzle(postgres(url, { prepare: false, max: 5 }), { schema }) as unknown as Db;
  }
  return globalForDb.__haltevDb;
}

export type DecodedJwt = { sub: string; role: string; email?: string; [key: string]: unknown };

/** Semua query dari user: transaksi dengan identitas user sehingga RLS berlaku. */
export function rlsDb(claims: DecodedJwt) {
  return {
    tx<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
      return getDb().transaction(async (tx) => {
        await tx.execute(sql`select set_config('request.jwt.claims', ${JSON.stringify(claims)}, true)`);
        await tx.execute(sql`set local role authenticated`);
        return fn(tx);
      });
    },
  };
}

/** MELEWATI RLS. Hanya untuk src/jobs/** dan src/db/seed/** (dijaga ESLint). */
export const adminDb = () => getDb();

/** Hasil tx.execute berbeda antar driver (array vs { rows }). */
export function rowsOf<T>(result: unknown): T[] {
  return (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];
}
