import { createDb } from "../src/lib/db";
import { runMigrations } from "../src/lib/db/migrate";
import { parseEnv } from "../src/lib/env";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();
const { db, pool } = createDb(parseEnv(process.env).DATABASE_URL);
runMigrations(db)
  .then(() => console.log("Migration tamamlandı."))
  .catch((error: unknown) => {
    console.error("Migration başarısız:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
