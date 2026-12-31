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
  create table auth.users (id uuid primary key, email text, is_anonymous boolean not null default false);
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
async function asAnon(sql, params = []) {
  await db.exec(`reset role; select set_config('test.uid', '', false); set role anon;`);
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
check("Analiz uzmanı (baba) kendi uzman seçeneğini görüyor",
  babaOpts[0].options.some((o) => o.id === "n1_u" && o.specialty === "analiz"));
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
  (await as(OGUL, `select * from found_evidence where type <> 'cagri'`)).rows.length === 1);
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

// --- Uzmanlık ve ekipman ---
console.log("\nUzmanlık ve ekipman\n");
const ug = (await as(OGUL, `select use_equipment($1, 'ev_kayit') as r`, [gameId])).rows[0].r;
check("Gözlem uzmanı UV Fener'le gizli katmanı buldu", ug.found === true && ug.text.includes("03:12"));
check("Ortak, bulunan katmanı dosyada görüyor",
  (await as(BABA, `select * from inspections where game_id = $1 and found`, [gameId])).rows.length === 1);
check("Aynı delil aynı ekipmanla ikinci kez incelenemiyor",
  await fails(OGUL, `select use_equipment($1, 'ev_kayit')`, [gameId], "ZATEN_INCELENDI"));
check("Bulunmamış delil incelenemiyor",
  await fails(OGUL, `select use_equipment($1, 'ev_tuy')`, [gameId], "DELIL_BULUNMADI"));
check("Ekipman hakkı bitince kullanılamıyor",
  await fails(OGUL, `select use_equipment($1, 'ev_cizik')`, [gameId], "EKIPMAN_HAKKI_BITTI"));
const ub = (await as(BABA, `select use_equipment($1, 'ev_kayit') as r`, [gameId])).rows[0].r;
check("Başka uzmanlığın ekipmanı o katmanı bulamıyor",
  ub.found === false && ub.text.includes("Zaman Çizelgesi"));
check("Kalan ekipman hakkı doğru hesaplanıyor",
  (await as(BABA, `select equipment_left($1) as n`, [gameId])).rows[0].n === 0);
check("Yabancı ekipman kayıtlarını göremiyor",
  (await as(YABANCI, `select * from inspections`)).rows.length === 0);
check("Oyuncu inceleme tablosuna doğrudan yazamıyor",
  await fails(BABA, `insert into inspections (game_id, evidence_id, user_id, specialty, method, found, text, turn_no) values ($1,'ev_tuy',$2,'gozlem','ekipman',true,'x',1)`, [gameId, BABA]));
check("Açık vaka varken uzmanlık değiştirilemiyor",
  await fails(BABA, `select save_profile('Kartal Göz','teknoloji','{}')`, [], "UZMANLIK_KILITLI"));
await as(BABA, `select save_profile('Kartal Gözü','analiz','{}')`);
check("Açık vakada ad değiştirmek serbest",
  (await as(BABA, `select detective_name from profiles where id = $1`, [BABA])).rows[0].detective_name === "Kartal Gözü");
check("Ekibi olmayan vaka kapatamıyor",
  await fails(YABANCI, `select close_case()`, [], "EKIP_YOK"));
check("Girişsiz ziyaretçi yalnız davet kodu türünü sorabiliyor",
  (await db.query(`select string_agg(p.proname, ',' order by p.proname) as l from pg_proc p
    where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')`)).rows[0].l === "invite_code_kind");
await as(OGUL, `select close_case()`);
check("Biten vaka kapatılınca yeni vaka başlatılabiliyor",
  (await as(BABA, `select start_case('deneme-01') as g`)).rows[0].g !== gameId);
check("Yeni vaka açıkken uzmanlık yine kilitli",
  await fails(BABA, `select save_profile('Kartal Gözü','teknoloji','{}')`, [], "UZMANLIK_KILITLI"));

// --- Davet koduyla giriş (e-postasız ikinci oyuncu) ---
console.log("\nDavet koduyla giriş\n");
const ANNE = randomUUID(), COCUK = randomUUID(), YENI_CIHAZ = randomUUID(), MISAFIR = randomUUID();
await db.query(`insert into auth.users (id, email) values ($1,'anne@x')`, [ANNE]);
await db.query(`insert into auth.users (id, is_anonymous) values ($1,true),($2,true),($3,true)`, [COCUK, YENI_CIHAZ, MISAFIR]);

check("E-postalı ortak için yeniden bağlanma kodu üretilemiyor",
  await fails(BABA, `select new_reconnect_code()`, [], "ORTAK_EPOSTALI"));

await as(ANNE, `select save_profile('Baykuş','arsiv','{}')`);
const kod2 = (await as(ANNE, `select create_team('Gece Ekibi') as c`)).rows[0].c;
check("Giriş yapmamış kullanıcı kodun geçerli olduğunu görebiliyor",
  (await asAnon(`select invite_code_kind($1) as k`, [kod2])).rows[0].k === "yeni");
check("Yanlış kod giriş ekranında geçersiz görünüyor",
  (await asAnon(`select invite_code_kind('YANLIS0000') as k`)).rows[0].k === null);
check("Giriş yapmamış kullanıcı ekip tablosunu okuyamıyor",
  await asAnon(`select * from teams`).then(() => false, () => true));

await as(COCUK, `select save_profile('Tilki','gozlem','{}')`);
check("E-postasız hesap ekip kuramıyor",
  await fails(COCUK, `select create_team('Benim')`, [], "MISAFIR_EKIP_KURAMAZ"));
await as(COCUK, `select join_team($1)`, [kod2]);
check("E-postasız hesap davet koduyla ekibe katıldı",
  (await as(COCUK, `select * from team_members`)).rows.length === 2);

const oyun2 = (await as(ANNE, `select start_case('deneme-01') as g`)).rows[0].g;
check("Analiz seçeneği arşiv uzmanına görünmüyor",
  !JSON.stringify((await as(ANNE, `select options from pending_options`)).rows).includes("n1_u"));
await as(ANNE, `select submit_decision($1, 1, 'n1_a', $2)`, [oyun2, randomUUID()]);
check("Sıra e-postasız oyuncuya geçti",
  (await as(COCUK, `select active_player from games`)).rows[0].active_player === COCUK);

check("E-postasız oyuncu yeniden bağlanma kodu üretemiyor",
  await fails(COCUK, `select new_reconnect_code()`, [], "MISAFIR_KOD_URETEMEZ"));
const geriKod = (await as(ANNE, `select new_reconnect_code() as c`)).rows[0].c;
check("Yeniden bağlanma kodu 'geri' türünde görünüyor",
  (await asAnon(`select invite_code_kind($1) as k`, [geriKod])).rows[0].k === "geri");

await as(YENI_CIHAZ, `select join_team($1)`, [geriKod]);
const yeniProfil = (await as(YENI_CIHAZ, `select * from profiles where id = $1`, [YENI_CIHAZ])).rows[0];
check("Yeni cihazda karakter geri geldi", yeniProfil?.detective_name === "Tilki");
check("Yeni cihazda sıra ve seçenekler korunuyor",
  (await as(YENI_CIHAZ, `select active_player from games`)).rows[0].active_player === YENI_CIHAZ &&
  (await as(YENI_CIHAZ, `select * from pending_options`)).rows.length === 1);
check("Eski cihazdaki hesap artık ekibi göremiyor",
  (await as(COCUK, `select * from games`)).rows.length === 0);
check("Yeniden bağlanma kodu tek kullanımlık",
  await fails(MISAFIR, `select join_team($1)`, [geriKod], "KOD_GECERSIZ"));
await as(YENI_CIHAZ, `select submit_decision($1, 2, 'n2_b', $2)`, [oyun2, randomUUID()]);
check("Uzman olmayan yol: katman hikâyeyle ortaya çıktı (ortak dosyada)",
  (await as(ANNE, `select * from inspections where evidence_id = 'ev_tuy' and method = 'hikaye' and found`)).rows.length === 1);
check("Hikâyeyle açılan katman ekipmanla tekrar açılamıyor (hak harcanmıyor)",
  await fails(YENI_CIHAZ, `select use_equipment($1, 'ev_tuy')`, [oyun2], "ZATEN_INCELENDI"));
check("Yeni cihazdan oyuna devam edilebiliyor",
  (await as(ANNE, `select turn_no from games`)).rows[0].turn_no === 3);

// --- Paket A: çağrı, dosya kayıtları, teori, ipucu, DP ---
console.log("\nÇağrı, teori, ipucu, DP\n");
const ALI = randomUUID(), VELI = randomUUID();
await db.query(`insert into auth.users (id, email) values ($1,'ali@x'),($2,'veli@x')`, [ALI, VELI]);
await as(ALI, `select save_profile('Şahin','iletisim','{}')`);
await as(VELI, `select save_profile('Baykuş','gozlem','{}')`);
const kod3 = (await as(ALI, `select create_team('Çağrı Ekibi') as c`)).rows[0].c;
await as(VELI, `select join_team($1)`, [kod3]);

check("Çağrı bilgileri vaka listesinde görünüyor",
  (await as(VELI, `select call_type from cases_public where id = 'deneme-01'`)).rows[0].call_type === "ziyaretci");
const k1 = (await as(VELI, `select accept_case('deneme-01') as r`)).rows[0].r;
check("Tek kabul vakayı başlatmıyor", k1.basladi === false && (await as(ALI, `select * from games`)).rows.length === 0);
check("Ortak, diğerinin kabulünü görüyor",
  (await as(ALI, `select * from case_accepts`)).rows.length === 1);
const k2 = (await as(ALI, `select accept_case('deneme-01') as r`)).rows[0].r;
const oyun3 = k2.game;
check("İki kabulle vaka başladı", k2.basladi === true && !!oyun3);
const g3a = (await as(ALI, `select * from games where id = $1`, [oyun3])).rows[0];
check("İlk sırayı çağrıyı ilk kabul eden aldı", g3a.active_player === VELI);
check("Kabuller vaka başlayınca temizlendi", (await as(ALI, `select * from case_accepts`)).rows.length === 0);
check("Çağrı belgesi ilk delil olarak dosyada",
  (await as(ALI, `select * from found_evidence where game_id = $1 and evidence_id = 'cagri'`, [oyun3])).rows.length === 1);
check("Başlangıç kayıtları (şüpheliler, mekân, zaman) dosyada",
  (await as(ALI, `select * from found_items where game_id = $1`, [oyun3])).rows.length === 5);
const u1 = (await as(ALI, `select use_equipment($1, 'cagri') as r`, [oyun3])).rows[0].r;
check("İletişim uzmanı çağrının gizli katmanını buldu", u1.found === true);

check("Teori erken açılamıyor",
  await fails(ALI, `select propose_theory($1,'sp_pamuk','itti','puskul','["cagri"]')`, [oyun3], "TEORI_KAPALI"));
await as(VELI, `select submit_decision($1, 1, 'n1_c', $2)`, [oyun3, randomUUID()]);
check("Seçenek etkisiyle ifade kaydı dosyaya düştü",
  (await as(ALI, `select * from found_items where item_id = 'if_hasan'`)).rows.length === 1);
check("Karar veren DP kazandı",
  (await as(VELI, `select xp from profiles where id = $1`, [VELI])).rows[0].xp >= 10);
await as(ALI, `select submit_decision($1, 2, 'n2_b', $2)`, [oyun3, randomUUID()]);
const h1 = (await as(VELI, `select request_hint($1) as r`, [oyun3])).rows[0].r;
const h2 = (await as(ALI, `select request_hint($1) as r`, [oyun3])).rows[0].r;
check("İpuçları seviye sırasıyla geliyor", h1.level === 1 && h2.level === 2);
check("Ortak, alınan ipuçlarını görüyor", (await as(VELI, `select * from hints_used`)).rows.length === 2);
await as(VELI, `select submit_decision($1, 3, 'n3_a', $2)`, [oyun3, randomUUID()]);

check("Bulunmamış şüpheli/delil ile teori kurulamıyor",
  await fails(ALI, `select propose_theory($1,'sp_pamuk','itti','puskul','["ev_kayit"]')`, [oyun3], "TEORI_GECERSIZ"));
check("Teori formunda gerçek çözüm yok",
  !JSON.stringify((await as(ALI, `select theory_options($1) as r`, [oyun3])).rows[0].r).includes("culprit"));
await as(ALI, `select propose_theory($1,'sp_pamuk','itti','puskul','["ev_tuy","ev_cizik"]')`, [oyun3]);
check("Teoriyi öneren kendisi onaylayamıyor",
  await fails(ALI, `select confirm_theory($1)`, [oyun3], "ORTAK_ONAYLAMALI"));
const xpOnce = (await as(ALI, `select xp from profiles where id = $1`, [ALI])).rows[0].xp;
const sonuc = (await as(VELI, `select confirm_theory($1) as r`, [oyun3])).rows[0].r;
check("Puan doğru hesaplandı (35+20+15+20−6 ipucu = 84)", sonuc.puan === 84 && sonuc.derece === "Keskin Göz");
check("Doğru teoriye tam final sahnesi geldi", sonuc.final_turu === "tam" && sonuc.final.includes("Pamuk"));
check("Vaka bitti", (await as(ALI, `select status from games where id = $1`, [oyun3])).rows[0].status === "finished");
check("Puan iki oyuncuya da DP olarak yazıldı",
  (await as(ALI, `select xp from profiles where id = $1`, [ALI])).rows[0].xp === xpOnce + 84);
check("Seviye DP'ye göre yükseldi", (await as(ALI, `select level from profiles where id = $1`, [ALI])).rows[0].level >= 2);
check("Puanlanmış teori değiştirilemiyor",
  await fails(ALI, `select propose_theory($1,'sp_hasan','itti','puskul','["ev_tuy"]')`, [oyun3]));
check("Yabancı teori ve ipuçlarını göremiyor",
  (await as(YABANCI, `select * from theories`)).rows.length === 0 && (await as(YABANCI, `select * from hints_used`)).rows.length === 0);
check("Oyuncu DP'sini doğrudan değiştiremiyor",
  await fails(ALI, `update profiles set level = 10 where id = $1`, [ALI]));

// --- Gece Pusulası: ilk tam vaka baştan sona ---
console.log("\nGece Pusulası (Paris)\n");
const gp = JSON.parse(readFileSync(join(root, "content", "cases", "gece-pusulasi.json"), "utf8"));
check("Gece Pusulası doğrulayıcıdan geçiyor", validateCase(gp).length === 0);
await db.exec(caseToSql(gp));
const ZEY = randomUUID(), KER = randomUUID();
await db.query(`insert into auth.users (id, email) values ($1,'zey@x'),($2,'ker@x')`, [ZEY, KER]);
await as(ZEY, `select save_profile('Tilki','teknoloji','{}')`);
await as(KER, `select save_profile('Kartal','arsiv','{}')`);
const kod4 = (await as(ZEY, `select create_team('Paris Ekibi') as c`)).rows[0].c;
await as(KER, `select join_team($1)`, [kod4]);
check("Çağrı listesinde Gece Pusulası en üstte",
  (await as(KER, `select id, call_type from cases_public order by sort_order, id limit 1`)).rows[0].call_type === "mektup");
await as(ZEY, `select accept_case('gece-pusulasi')`);
const gpOyun = (await as(KER, `select accept_case('gece-pusulasi') as r`)).rows[0].r.game;
check("Dört şüpheli baştan dosyada",
  (await as(KER, `select * from found_items where game_id = $1 and kind = 'supheli'`, [gpOyun])).rows.length === 4);
const yol = [[ZEY,"t1_b"],[KER,"t2_b"],[ZEY,"t3_b"],[KER,"t4_b"],[ZEY,"t5_b"],[KER,"t6_a"],
             [ZEY,"t7_c"],[KER,"t8_a"],[ZEY,"t9_b"],[KER,"t10_u"],[ZEY,"t11_a"],[KER,"t12_a"]];
let gpHata = null, uzmanGordu = false;
for (const [i, [u, opt]] of yol.entries()) {
  const sec = (await as(u, `select options from pending_options where game_id = $1`, [gpOyun])).rows[0]?.options ?? [];
  if (sec.length !== 3) { gpHata = `tur ${i + 1}: ${sec.length} seçenek`; break; }
  if (opt === "t10_u") uzmanGordu = sec.some((o) => o.id === "t10_u" && o.specialty === "arsiv");
  try { await as(u, `select submit_decision($1, $2, $3, $4)`, [gpOyun, i + 1, opt, randomUUID()]); }
  catch (e) { gpHata = `tur ${i + 1}: ${e.message}`; break; }
}
check("12 tur boyunca her turda 3 seçenek ve hatasız ilerleme" + (gpHata ? ` (${gpHata})` : ""), gpHata === null);
check("Arşiv uzmanı kendi uzman seçeneğini gördü", uzmanGordu);
check("Vaka teori aşamasına geldi",
  (await as(ZEY, `select status from games where id = $1`, [gpOyun])).rows[0].status === "theory");
check("Teknoloji katmanı hikâyeyle (dolambaçlı yol) açıldı",
  (await as(ZEY, `select * from inspections where game_id = $1 and evidence_id = 'ev_kasa_kayit' and method = 'hikaye'`, [gpOyun])).rows.length === 1);
check("Pusula parçası (sekiz kollu yıldız) dosyada",
  (await as(ZEY, `select * from found_evidence where game_id = $1 and evidence_id = 'ev_yildiz'`, [gpOyun])).rows.length === 1);
await as(ZEY, `select propose_theory($1,'sp_helene','kopya','hak','["ev_cila","ev_kasa_kayit","ev_fatura"]')`, [gpOyun]);
const gpSonuc = (await as(KER, `select confirm_theory($1) as r`, [gpOyun])).rows[0].r;
check("Kusursuz teori 100 puan ve 'Usta İz Sürücü'", gpSonuc.puan === 100 && gpSonuc.derece === "Usta İz Sürücü");
check("Tam final: astrolab bulundu", gpSonuc.final_turu === "tam" && gpSonuc.final.includes("Gece Pusulası"));

console.log(`\nSonuç: ${ok} geçti, ${bad} kaldı\n`);
process.exit(bad ? 1 : 0);
