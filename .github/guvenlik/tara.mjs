// Gizli bilgi tarayıcısı: parola, anahtar ve kurtarma kodu gibi dosyalar depoya girmesin.
// Bulduğu değeri asla yazmaz; yalnız dosya, satır ve tür yazar. Paket kurmaz, internete çıkmaz.
//
//   node .github/guvenlik/tara.mjs             bütün ağaç (yok sayılmayan yeni dosyalar dahil)
//   node .github/guvenlik/tara.mjs --eklenen   yalnız "git add" ile eklenmiş hâl (yedekten önce)
//   node .github/guvenlik/tara.mjs --ozet      istisna yazarken gereken özeti de gösterir; yalnız kendi bilgisayarında kullan
//
// Çıkış: 0 temiz, 1 bulgu var, 2 tarama yapılamadı.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, lstatSync, openSync, readFileSync, readSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BURASI = fileURLToPath(new URL('.', import.meta.url));
const SINIR = 64 * 1024 * 1024;

/* ---------- Dosya adları ---------- */
// Adlar küçük harfe ve Türkçe işaretsiz hâle çevrilip bakılır: "Şifrelerim.TXT" → "sifrelerim.txt"
export const sade = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const KAYNAK = /\.(?:[cm]?[jt]sx?|css|html|sql|kts?|py|svg)$/; // aynı sözcüğü adında taşıyabilen kaynak dosyalar (ör. sifre-sifirla.tsx); .gitignore ile aynı liste
const not = (re) => (ad) => re.test(ad) && !KAYNAK.test(ad);
const ADLAR = [
  ['ortam dosyası', (ad) => /^\.env(?:\.|$)/.test(ad) && !/\.(?:example|sample|template|ornek)$/.test(ad)],
  ['anahtar dosyası', (ad) => /\.(?:pem|key|p12|pfx|jks|keystore|ppk|kdbx)$/.test(ad) || /^id_(?:rsa|dsa|ecdsa|ed25519)$/.test(ad)],
  ['hesap bilgisi dosyası', (ad) => /^(?:\.netrc|\.pgpass|\.git-credentials|credentials(?:[-_. ].*)?\.json|client_secret.*\.json|.*service[-_ ]?account.*\.json|secrets?\.(?:json|ya?ml|toml|txt))$/.test(ad) || /\.token$/.test(ad)],
  ['kurtarma kodu dosyası', not(/recovery.{0,3}code|backup.{0,3}code|kurtarma.{0,3}kod|yedek.{0,3}kod(?:u|lar)/)],
  ['parola notu', not(/giris.{0,3}bilgi|sifre|parola|password/)],
];
const KLASOR = /(?:^|\/)(?:sifreler|parolalar|passwords|[^/]*(?:recovery|backup|kurtarma)[^/]*(?:code|kod)[^/]*)\//; // bu klasörlerin içindeki her not bulgudur

/* ---------- İçerik ---------- */
const jwtRolu = (j) => { try { return JSON.parse(Buffer.from(j.split('.')[1], 'base64url').toString()).role; } catch { return undefined; } };
const ICERIK = [
  ['özel anahtar', /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----[\s\S]{0,200}?[A-Za-z0-9+/]{40}/g],
  ['GitHub anahtarı', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/g],
  ['AWS anahtarı', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ['Google anahtarı', /\b(?:AIza[\w-]{35}|GOCSPX-[\w-]{28})(?![\w-])/g],
  ['yapay zekâ servisi anahtarı', /(?<![\w-])sk-(?:(?:ant|proj|svcacct|admin)-[\w-]{20,}|[A-Za-z0-9]{32,})/g],
  ['Stripe anahtarı', /\b(?:[sr]k_live_[A-Za-z0-9]{20,}|whsec_[A-Za-z0-9+/]{24,})/g],
  ['Slack anahtarı', /\bxox[abeoprs]-[A-Za-z0-9-]{20,}|hooks\.slack\.com\/services\/T\w+\/B\w+\/\w{16,}/g],
  ['npm anahtarı', /\bnpm_[A-Za-z0-9]{36}\b/g],
  ['Vercel anahtarı', /\bvc[pickar]_[A-Za-z0-9]{24,}/g],
  ['Supabase gizli anahtarı', /\b(?:sb_secret_[\w-]{20,}|sbp_[a-f0-9]{40})/g],
  ['Neon anahtarı', /\b(?:napi_[a-z0-9]{40,}|npg_[A-Za-z0-9]{10,})/g],
  ['SendGrid anahtarı', /\bSG\.[\w-]{20,}\.[\w-]{40,}/g],
  ['Telegram bot anahtarı', /\b\d{8,10}:AA[\w-]{33}(?![\w-])/g],
  // Supabase'in "anon" anahtarı tarayıcıya gitmek için yapılmıştır, gizli değildir; öteki bütün JWT'ler bulgudur.
  ['oturum ya da servis anahtarı (JWT)', /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{16,}/g, (j) => jwtRolu(j) !== 'anon'],
  ['parolalı bağlantı adresi', /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s:@/"'`<>${}]+:[^\s@/"'`<>${}]{3,}@[\w.-]+/g],
];
// Örnek ortam dosyalarında (.env.example) gizli olması gereken alan boş ya da istisnada yazılı örnek değer olmalı.
const ORNEK_ORTAM = /^\.env\./;
const ATAMA = /^[ \t]*(?:export[ \t]+)?\w*(?:SECRET|TOKEN|PASSWORD|PASSWD|API_?KEY|ANON_KEY|PRIVATE_KEY|SETUP_CODE)\w*[ \t]*=[ \t]*["']?([^\s"'#]{8,})/gim;

/* ---------- İstisnalar ---------- */
export const ozet = (v) => createHash('sha256').update(v).digest('hex').slice(0, 24);
// Her istisna tek dosya + tek tür + tek değerdir: değer ya da dosya değişirse istisna düşer.
const istisnalariOku = () => JSON.parse(readFileSync(join(BURASI, 'istisnalar.json'), 'utf8'));

/* ---------- Tarama ---------- */
function metin(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.toString('utf16le'); // Not Defteri ve PowerShell böyle kaydedebilir
  if (buf[0] === 0xfe && buf[1] === 0xff) return Buffer.from(buf.subarray(0, buf.length & ~1)).swap16().toString('utf16le');
  return buf.subarray(0, 8192).includes(0) ? null : buf.toString('utf8'); // null: ikili dosya, içine bakılmaz
}

// Tek dosya. oku() dosyanın içeriğini verir; yalnız gerektiğinde çağrılır.
export function dosyayiTara(yol, oku, istisnalar = []) {
  const ad = sade(basename(yol)), bulgular = [];
  const ekle = (tur, deger, satir) => {
    const o = ozet(deger), i = istisnalar.find((x) => x.dosya === yol && x.tur === tur && x.ozet === o);
    if (i) i.kullanildi = true; else if (!bulgular.some((b) => b.tur === tur && b.satir === satir)) bulgular.push({ dosya: yol, satir, tur, ozet: o });
  };
  const buf = oku();
  const adTuru = ADLAR.find(([, uyar]) => uyar(ad))?.[0] ?? (KLASOR.test(sade(yol)) && !KAYNAK.test(ad) ? 'parola klasöründeki dosya' : null);
  if (adTuru) ekle(adTuru, buf, 0);
  const m = metin(buf); if (m === null) return bulgular;
  const satir = (i) => { let n = 1; for (let k = m.indexOf('\n'); k !== -1 && k < i; k = m.indexOf('\n', k + 1)) n++; return n; };
  for (const [tur, re, sec] of ICERIK) for (const x of m.matchAll(re)) if (!sec || sec(x[0])) ekle(tur, x[0], satir(x.index));
  if (ORNEK_ORTAM.test(ad)) for (const x of m.matchAll(ATAMA)) ekle('örnek ortam dosyasında dolu gizli alan', x[1], satir(x.index));
  return bulgular;
}

const git = (kok, ...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: kok, maxBuffer: SINIR * 4, stdio: ['ignore', 'pipe', 'pipe'] });
const liste = (buf) => [...new Set(buf.toString('utf8').split('\0').filter(Boolean))]; // -z: boşluk, tırnak ve Türkçe harf bozulmaz

// Büyük ikili dosyalar (ses, model) baştan sona okunmaz.
function diskten(yol) {
  const boy = lstatSync(yol).size; if (boy <= 1 << 20) return readFileSync(yol);
  const bas = Buffer.alloc(8192), f = openSync(yol, 'r'); try { readSync(f, bas, 0, 8192, 0); } finally { closeSync(f); }
  if (metin(bas) === null) return bas;
  if (boy > SINIR) throw new Error(`metin dosyası taranamayacak kadar büyük: ${yol}`);
  return readFileSync(yol);
}

export function tara(kok, { eklenen = false, istisnalar = [] } = {}) {
  let yollar, oku;
  if (eklenen) {
    yollar = liste(git(kok, 'diff', '--cached', '--name-only', '-z', '--no-renames', '--diff-filter=ACMT'));
    oku = (y) => git(kok, 'show', `:./${y}`);
  } else {
    yollar = liste(git(kok, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'))
      .filter((y) => { try { return lstatSync(join(kok, y)).isFile(); } catch { return false; } }); // silinmiş dosya, bağ ve alt depo atlanır
    oku = (y) => diskten(join(kok, y));
  }
  return { sayi: yollar.length, bulgular: yollar.flatMap((y) => dosyayiTara(y, () => oku(y), istisnalar)) };
}

function calistir(argv) {
  const bilinmeyen = argv.find((a) => !['--eklenen', '--ozet'].includes(a));
  if (bilinmeyen) { console.error(`Bilinmeyen seçenek: ${bilinmeyen}`); return 2; }
  const kok = git(process.cwd(), 'rev-parse', '--show-toplevel').toString().replace(/\r?\n$/, '');
  const eklenen = argv.includes('--eklenen'), istisnalar = istisnalariOku();
  const { sayi, bulgular } = tara(kok, { eklenen, istisnalar });
  const gorunur = (s) => s.replace(/[\u0000-\u001f\u007f]/g, '?');
  for (const b of bulgular) console.error(`BULGU  ${gorunur(b.dosya)}${b.satir ? ':' + b.satir : ''}  ${b.tur}${argv.includes('--ozet') ? '  özet=' + b.ozet : ''}`);
  if (!eklenen) for (const i of istisnalar) if (!i.kullanildi) console.log(`Not: artık gerekmeyen istisna, silinebilir: ${i.dosya} (${i.tur})`);
  if (bulgular.length) {
    console.error(`\n${sayi} dosya tarandı, ${bulgular.length} şüpheli yer var. Gerçek bilgiyse dosyadan çıkar ve o parolayı ya da anahtarı yenile;`);
    console.error('bir kez GitHub\'a gittiyse silmek yetmez. Zararsız örnekse .github/guvenlik/istisnalar.json içine gerekçesiyle yaz.');
    return 1;
  }
  console.log(`Temiz: ${sayi} dosya tarandı.`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = calistir(process.argv.slice(2)); } catch (e) { console.error(`Tarama yapılamadı: ${e.message}`); process.exitCode = 2; }
}
