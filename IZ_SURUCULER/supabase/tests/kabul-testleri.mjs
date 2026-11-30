// AŞAMA 1 kabul testleri – veritabanı kuralları.
// Gerçek Supabase gerekmez: PGlite (tarayıcıda/Node'da çalışan PostgreSQL) kullanılır.
// Çalıştırma:  npm run test:db

import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { validateCase, caseToSql } from "../../tools/case-to-sql.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const db = new PGlite();

// --- Supabase'in auth şemasının küçük bir taklidi ---
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to authenticated, anon;
  grant execute on function auth.uid() to authenticated, anon;
`);

for (const f of readdirSync(join(root, "supabase", "migrations")).sort())
  await db.exec(readFileSync(join(root, "supabase", "migrations", f), "utf8"));

const plan = JSON.parse(readFileSync(join(root, "content", "cases", "deneme-01.json"), "utf8"));
const caseErrors = validateCase(plan);
await db.exec(caseToSql(plan));

// --- Yardımcılar ---
const BABA = randomUUID(), OGUL = randomUUID(), YABANCI = randomUUID();
await db.query(`insert into auth.users values ($1,'baba@x'),($2,'ogul@x'),($3,'yabanci@x')`, [BABA, OGUL, YABANCI]);

async function as(uid, sql, params = []) {
  await db.exec(`reset role; select set_config('test.uid', '${uid}', false); set role authenticated;`);
  try { return await db.query(sql, params); }
  finally { await db.exec(`reset role;`); }
}
async function fails(uid, sql, params, code) {
  try { await as(uid, sql, params); return false; }
  catch (e) { return code ? String(e.message).includes(code) : true; }
}

let ok = 0, bad = 0;
function check(name, cond) {
  if (cond) { ok++; console.log("  ✅ " + name); } else { bad++; console.log("  ❌ " + name); }
}

console.log("\nİZ SÜRÜCÜLER – AŞAMA 1 kabul testleri\n");

check("Deneme vakası doğrulayıcıdan geçiyor", caseErrors.length === 0);

// Profil
await as(BABA, `select save_profile('Kartal Göz','analiz','{}')`);
await as(OGUL, `select save_profile('Şimşek','gozlem','{}')`);
await as(YABANCI, `select save_profile('Meraklı','teknoloji','{}')`);
check("Oyuncu xp değerini doğrudan değiştiremiyor",
  await fails(BABA, `update profiles set xp = 9999 where id = $1`, [BABA]));

// Ekip
const code = (await as(BABA, `select create_team('Baba-Oğul Ajansı') as c`)).rows[0].c;
check("Davet kodu 10 karakter", code.length === 10);
check("Karakteri olmayan/ekipte olan tekrar ekip kuramıyor",
  await fails(BABA, `select create_team('İkinci')`, [], "ZATEN_EKIPTESIN"));
check("Ortak gelmeden vaka başlatılamıyor",
  await fails(BABA, `select start_case('deneme-01')`, [], "ORTAK_BEKLENIYOR"));
check("Yanlış davet kodu reddediliyor",
  await fails(OGUL, `select join_team('YANLIS0000')`, [], "KOD_GECERSIZ"));
await as(OGUL, `select join_team($1)`, [code.toLowerCase()]);
check("Davet kodu tek kullanımlık (üçüncü kişi katılamıyor)",
  await fails(YABANCI, `select join_team($1)`, [code], "KOD_GECERSIZ"));
check("Yabancı, ekibin bilgilerini göremiyor",
  (await as(YABANCI, `select * from teams`)).rows.length === 0);
check("Oğul, babanın profilini görebiliyor",
  (await as(OGUL, `select * from profiles where id = $1`, [BABA])).rows.length === 1);

// Vaka gizliliği
check("Oyuncu vaka gerçeğini (case_secrets) okuyamıyor",
  await fails(BABA, `select * from case_secrets`));
check("Oyuncu oyun tablosuna doğrudan yazamıyor",
  await fails(BABA, `insert into games (team_id, case_id, current_node, current_scene) values ($1,'deneme-01','n1','x')`, [randomUUID()]));

// Vaka başlat
const gameId = (await as(BABA, `select start_case('deneme-01') as g`)).rows[0].g;
check("İkinci açık vaka başlatılamıyor",
  await fails(OGUL, `select start_case('deneme-01')`, [], "ACIK_VAKA_VAR"));

const babaOpts = (await as(BABA, `select options from pending_options where game_id = $1`, [gameId])).rows;
check("Aktif oyuncu (baba) tam 3 seçenek görüyor", babaOpts.length === 1 && babaOpts[0].options.length === 3);
check("Seçeneklerde gizli etki bilgisi yok", !JSON.stringify(babaOpts[0].options).includes("effects"));
check("Sırası olmayan (oğul) seçenekleri göremiyor",
  (await as(OGUL, `select * from pending_options`)).rows.length === 0);
check("Sırası olmayan (oğul) karar veremiyor",
  await fails(OGUL, `select submit_decision($1, 1, 'n1_a', $2)`, [gameId, randomUUID()], "SIRA_SENDE_DEGIL"));
check("Sunulmamış seçenek gönderilemiyor",
  await fails(BABA, `select submit_decision($1, 1, 'n2_a', $2)`, [gameId, randomUUID()], "SECENEK_GECERSIZ"));

// Tur 1: baba kamerayı izler (bayrak koyar)
const key1 = randomUUID();
const r1 = (await as(BABA, `select submit_decision($1, 1, 'n1_b', $2) as r`, [gameId, key1])).rows[0].r;
check("Baba karar verdi", r1.ok === true && r1.tekrar === false);
const r1b = (await as(BABA, `select submit_decision($1, 1, 'n1_b', $2) as r`, [gameId, key1])).rows[0].r;
check("Aynı istek tekrar gönderilince çift kayıt oluşmuyor",
  r1b.tekrar === true && (await as(BABA, `select count(*)::int n from turns`)).rows[0].n === 1);
check("Eski tur numarasıyla yeni istek reddediliyor",
  await fails(BABA, `select submit_decision($1, 1, 'n1_a', $2)`, [gameId, randomUUID()]));

const g1 = (await as(OGUL, `select * from games where id = $1`, [gameId])).rows[0];
check("Sıra oğula geçti", g1.active_player === OGUL && g1.turn_no === 2);
check("'Son gelişme' bilgisi oluştu", g1.last_summary.startsWith("Kartal Göz"));
check("Oğul geçmişte yalnızca seçilen seçeneği görüyor",
  JSON.stringify((await as(OGUL, `select * from turns`)).rows).includes("n1_b") &&
  !JSON.stringify((await as(OGUL, `select * from turns`)).rows).includes("n1_a"));
check("Delil ortak dosyaya düştü (iki oyuncu da görüyor)",
  (await as(OGUL, `select * from found_evidence`)).rows.length === 1);
check("Delilin gizli anlamı oyuncuya gitmiyor",
  !JSON.stringify((await as(OGUL, `select * from found_evidence`)).rows).includes("Hırsız dışarıdan"));
check("Baba artık seçenek göremiyor",
  (await as(BABA, `select * from pending_options`)).rows.length === 0);

const ogulOpts = (await as(OGUL, `select options from pending_options`)).rows[0].options.map((o) => o.id);
check("Önceki karar sonraki seçenekleri etkiledi (kamera seçeneği gizlendi)",
  !ogulOpts.includes("n2_c") && ogulOpts.includes("n2_d"));

// Tur 2 ve 3
await as(OGUL, `select submit_decision($1, 2, $2, $3)`, [gameId, ogulOpts[0], randomUUID()]);
await as(BABA, `select submit_decision($1, 3, 'n3_a', $2)`, [gameId, randomUUID()]);
const g3 = (await as(BABA, `select * from games where id = $1`, [gameId])).rows[0];
check("3 turdan sonra vaka teori aşamasına geçti", g3.status === "theory" && g3.active_player === null);
check("Teori aşamasında karar verilemiyor",
  await fails(OGUL, `select submit_decision($1, 4, 'n3_a', $2)`, [gameId, randomUUID()], "OYUN_AKTIF_DEGIL"));

console.log(`\nSonuç: ${ok} geçti, ${bad} kaldı\n`);
process.exit(bad ? 1 : 0);
