import { parseEnv } from "../src/lib/env";
import { loadLocalEnv } from "./load-env";
import { configFromUrl, ensureDatabase, startServer, stopServer } from "./pg-local";

async function main(): Promise<void> {
  loadLocalEnv();
  const env = parseEnv(process.env);
  const cfg = configFromUrl(env.DATABASE_URL);
  const command = process.argv[2];

  if (command === "start") {
    await startServer(cfg);
    await ensureDatabase(env.DATABASE_URL);
    if (env.DATABASE_URL_TEST) await ensureDatabase(env.DATABASE_URL_TEST);
    console.log(`PostgreSQL çalışıyor (port ${cfg.port}). Durdurmak için: pnpm db:stop`);
  } else if (command === "stop") {
    await stopServer(cfg);
    console.log("PostgreSQL durduruldu.");
  } else {
    console.error("Kullanım: tsx scripts/db.ts start|stop");
    process.exit(1);
  }
}

main().catch((error: unknown) => {
  console.error("Veritabanı komutu başarısız:", error instanceof Error ? error.message : error);
  process.exit(1);
});
