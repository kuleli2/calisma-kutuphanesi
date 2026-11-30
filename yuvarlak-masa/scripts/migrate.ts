import { createDb } from "../src/lib/db";
import { runMigrations } from "../src/lib/db/migrate";
import { parseEnv } from "../src/lib/env";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();
// Hosted Postgres (Neon) gives a pooled DATABASE_URL for the app and a direct
// DATABASE_URL_UNPOOLED; schema changes should use the direct connection.
const { db, pool } = createDb(
  process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    parseEnv(process.env).DATABASE_URL,
);
runMigrations(db)
  .then(() => console.log("Migration tamamlandı."))
  .catch((error: unknown) => {
    console.error("Migration başarısız:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
