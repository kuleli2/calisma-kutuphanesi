/**
 * One-command setup for a fresh machine (including Claude Code cloud sessions):
 * creates .env.local with a random secret if missing, starts PostgreSQL, migrates and seeds.
 *   pnpm setup:local
 */
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

function run(cmd: string): void {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

if (!existsSync(".env.local")) {
  const example = readFileSync(".env.example", "utf8");
  const secret = randomBytes(32).toString("base64url");
  writeFileSync(
    ".env.local",
    example.replace(/^BETTER_AUTH_SECRET=.*$/m, `BETTER_AUTH_SECRET=${secret}`),
  );
  console.log(".env.local oluşturuldu (yeni gizli anahtarla).");
} else {
  console.log(".env.local zaten var; dokunulmadı.");
}

run("pnpm db:start");
run("pnpm db:migrate");
run("pnpm db:seed");
console.log("\nKurulum tamam. Hesap için: pnpm user:create · Uygulama: pnpm dev");
