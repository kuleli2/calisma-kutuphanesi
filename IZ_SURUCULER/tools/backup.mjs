#!/usr/bin/env node
// Oyun verilerini bilgisayarına JSON olarak yedekler (Supabase ücretsiz planında otomatik yedek yok).
// Kullanım:  npm run yedek
// Gerekli:   tools/.env.local dosyasında
//              SUPABASE_URL=https://PROJE-KODUN.supabase.co
//              SUPABASE_SECRET_KEY=...   (service_role / secret anahtar – YALNIZCA bu dosyada!)
// Not: Hesapların şifreleri yedeklenmez (Supabase bunları ayrıca korur).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const envFile = join(here, ".env.local");
if (!existsSync(envFile)) {
  console.error("❌ tools/.env.local bulunamadı. KURULUM.md, Adım 8'e bak.");
  process.exit(1);
}
const env = Object.fromEntries(readFileSync(envFile, "utf8").split(/\r?\n/)
  .filter((l) => l.includes("=") && !l.startsWith("#"))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));

const url = env.SUPABASE_URL, key = env.SUPABASE_SECRET_KEY;
const headers = { apikey: key, ...(key?.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}) };
const TABLES = ["profiles", "teams", "team_members", "cases_public", "case_secrets", "games",
                "pending_options", "turns", "found_evidence"];

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const outDir = join(here, "..", "yedekler", stamp);
mkdirSync(outDir, { recursive: true });

for (const t of TABLES) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${t}?select=*`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) { console.error(`❌ ${t}: ${res.status} ${await res.text()}`); process.exit(1); }
    const page = await res.json();
    rows.push(...page);
    if (page.length < 1000) break;
  }
  writeFileSync(join(outDir, `${t}.json`), JSON.stringify(rows, null, 2));
  console.log(`✅ ${t}: ${rows.length} satır`);
}
console.log(`\nYedek klasörü: ${outDir}`);
