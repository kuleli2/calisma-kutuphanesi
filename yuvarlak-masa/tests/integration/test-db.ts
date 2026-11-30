import { randomUUID } from "node:crypto";
import { createDb, type Database } from "@/lib/db";
import { runMigrations } from "@/lib/db/migrate";
import { dropDatabase, ensureDatabase } from "../../scripts/pg-local";

/** Creates a brand-new, empty database per test file and migrates it from scratch. */
export async function createTestDb(): Promise<{ db: Database; cleanup: () => Promise<void> }> {
  const base = process.env.DATABASE_URL_TEST;
  if (!base) throw new Error("DATABASE_URL_TEST tanımlı değil.");
  const url = new URL(base);
  url.pathname = `/test_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
  await ensureDatabase(url.toString());
  const { db, pool } = createDb(url.toString());
  await runMigrations(db);
  return {
    db,
    cleanup: async () => {
      await pool.end();
      await dropDatabase(url.toString());
    },
  };
}
