import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

export { schema };
export type Database = NodePgDatabase<typeof schema>;

export function createDb(connectionString: string): { db: Database; pool: pg.Pool } {
  // Serverless (Vercel): each instance is short-lived, so keep few connections and
  // release idle ones quickly; the hosted database's pooler does the real pooling.
  const serverless = Boolean(process.env.VERCEL);
  const pool = new pg.Pool({
    connectionString,
    max: serverless ? 3 : 10,
    idleTimeoutMillis: serverless ? 5_000 : 10_000,
  });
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
