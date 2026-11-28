import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

export { schema };
export type Database = NodePgDatabase<typeof schema>;

export function createDb(connectionString: string): { db: Database; pool: pg.Pool } {
  const pool = new pg.Pool({ connectionString, max: 10 });
  return { db: drizzle(pool, { schema }), pool };
}

let shared: { db: Database; pool: pg.Pool } | undefined;

/** Lazily created app-wide connection (uses DATABASE_URL only). */
export function getDb(): Database {
  shared ??= createDb(getEnv().DATABASE_URL);
  return shared.db;
}

/** Real connectivity check: runs `SELECT 1`. */
export async function checkDatabase(db: Database = getDb()): Promise<boolean> {
  try {
    await db.execute("select 1");
    return true;
  } catch {
    return false;
  }
}
