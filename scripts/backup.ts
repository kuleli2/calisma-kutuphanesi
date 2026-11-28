/**
 * Physical backup/restore of the local PostgreSQL data folder.
 * (The embedded-postgres package ships no pg_dump, so we copy the stopped data directory.)
 *
 *   pnpm db:backup                 -> backups/<timestamp>/
 *   pnpm db:restore <timestamp>    -> current data is kept as .data/pg.before-restore-<time>
 */
import { cpSync, existsSync, readdirSync, renameSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "../src/lib/env";
import { loadLocalEnv } from "./load-env";
import { configFromUrl, isRunning, startServer, stopServer } from "./pg-local";

const BACKUP_ROOT = path.resolve("backups");

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

async function main(): Promise<void> {
  loadLocalEnv();
  const cfg = configFromUrl(parseEnv(process.env).DATABASE_URL);
  const [command, name] = process.argv.slice(2);
  const wasRunning = await isRunning(cfg);

  if (command === "backup") {
    if (!existsSync(cfg.dataDir)) throw new Error("Yedeklenecek veri yok (.data/pg bulunamadı).");
    const target = path.join(BACKUP_ROOT, stamp(), "pg");
    if (wasRunning) await stopServer(cfg);
    try {
      cpSync(cfg.dataDir, target, { recursive: true });
    } finally {
      if (wasRunning) await startServer(cfg);
    }
    console.log(`Yedek alındı: ${path.relative(process.cwd(), path.dirname(target))}`);
    return;
  }

  if (command === "restore") {
    const available = existsSync(BACKUP_ROOT) ? readdirSync(BACKUP_ROOT).sort() : [];
    if (!name || !available.includes(name)) {
      console.error("Kullanım: pnpm db:restore <yedek-adı>");
      console.error(`Mevcut yedekler: ${available.join(", ") || "(yok)"}`);
      process.exit(1);
    }
    const source = path.join(BACKUP_ROOT, name, "pg");
    if (wasRunning) await stopServer(cfg);
    // Never delete current data: keep it beside the restored copy.
    const kept = `${cfg.dataDir}.before-restore-${stamp()}`;
    if (existsSync(cfg.dataDir)) renameSync(cfg.dataDir, kept);
    cpSync(source, cfg.dataDir, { recursive: true });
    if (wasRunning) await startServer(cfg);
    console.log(
      `Geri yüklendi: ${name}. Önceki veri saklandı: ${path.relative(process.cwd(), kept)}`,
    );
    return;
  }

  console.error("Kullanım: tsx scripts/backup.ts backup | restore <yedek-adı>");
  process.exit(1);
}

main().catch((error: unknown) => {
  console.error("Yedekleme işlemi başarısız:", error instanceof Error ? error.message : error);
  process.exit(1);
});
