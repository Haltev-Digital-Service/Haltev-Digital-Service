import { sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { rowsOf } from "@/db/client";
import { seedDemo } from "@/db/seed/demo";
import { createTestDb } from "./db";

it("seed membuat 20 konten dengan distribusi pilar PRD, dan aman diulang", async () => {
  const { db } = await createTestDb();
  const make = async (email: string) =>
    rowsOf<{ id: string }>(await db.execute(sql`insert into auth.users (email) values (${email}) returning id`))[0].id;
  const users = { adminId: await make("a@x.id"), ownerId: await make("o@x.id"), staffId: await make("s@x.id") };

  expect(await seedDemo(users)).toEqual({ skipped: false });
  const rows = rowsOf<{ name: string; n: number }>(
    await db.execute(sql`select p.name, count(*)::int as n from content_items i join content_pillars p on p.id = i.pillar_id
      where i.status = 'menunggu_review_brief' group by p.name`),
  );
  expect(Object.fromEntries(rows.map((r) => [r.name, r.n]))).toEqual({ Education: 10, Community: 4, Trust: 3, Engagement: 2, Product: 1 });
  expect(await seedDemo(users)).toEqual({ skipped: true });
});
