import { createDb } from "../src/lib/db";
import { parseEnv } from "../src/lib/env";
import { seedDepartments } from "../src/modules/core";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();
const { db, pool } = createDb(parseEnv(process.env).DATABASE_URL);
seedDepartments(db)
  .then((codes) =>
    console.log(
      codes.length ? `Eklenen departmanlar: ${codes.join(", ")}` : "Departmanlar zaten mevcut.",
    ),
  )
  .catch((error: unknown) => {
    console.error("Seed başarısız:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
