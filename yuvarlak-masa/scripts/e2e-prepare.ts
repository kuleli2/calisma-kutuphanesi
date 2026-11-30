/**
 * Prepares a fresh, throwaway database for Playwright: migrate, seed, test owner, one DEMO approval.
 * The real development database is never touched.
 */
import { createDb } from "../src/lib/db";
import { runMigrations } from "../src/lib/db/migrate";
import { requestApproval } from "../src/modules/approvals";
import { createOwner, seedDepartments } from "../src/modules/core";
import { E2E_OWNER } from "../tests/e2e/fixtures";
import { loadLocalEnv } from "./load-env";
import { configFromUrl, dropDatabase, ensureDatabase, startServer } from "./pg-local";

async function main(): Promise<void> {
  loadLocalEnv();
  const url = process.env.DATABASE_URL;
  if (!url || !url.includes("_e2e")) throw new Error("e2e-prepare only runs on an *_e2e database");
  await startServer(configFromUrl(url));
  await dropDatabase(url);
  await ensureDatabase(url);
  const { db, pool } = createDb(url);
  try {
    await runMigrations(db);
    await seedDepartments(db);
    await createOwner(db, E2E_OWNER);
    await requestApproval(db, {
      actionType: "demo.motion",
      payload: { title: "3. bölümün açılışı iki paragraf kısalsın mı?", demo: true },
      requestedBy: "lancelot",
    });
  } finally {
    await pool.end();
  }
  console.log("e2e veritabanı hazır");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
