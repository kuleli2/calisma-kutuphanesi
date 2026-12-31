// Tarayıcının testi: node --test .github/guvenlik/tara.test.mjs
// Sahte anahtarlar parça parça birleştirilir; yoksa hem GitHub'ın gönderim koruması hem tarayıcının kendisi bu dosyaya takılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dosyayiTara, ozet, tara } from './tara.mjs';

const TARA = fileURLToPath(new URL('tara.mjs', import.meta.url)), KOK = join(dirname(TARA), '..', '..');
const bir = (...p) => p.join(''), H = 'aB3dE5gH7jK9mN1pQ3sT5vX7zA9cE1fG3hJ5', b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (role) => [b64({ alg: 'HS256', typ: 'JWT' }), b64({ iss: 'supabase', role }), H].join('.');
const SAHTE = {
  'özel anahtar': bir('-----BEGIN ', 'PRIVATE KEY-----\n', H, H, '\n-----END ', 'PRIVATE KEY-----'),
  'GitHub anahtarı': bir('gh', 'p_', H),
  'AWS anahtarı': bir('AK', 'IA', 'Q3ST5VX7ZA9CE1FG'),
  'Google anahtarı': bir('AI', 'za', H.slice(0, 35)),
  'yapay zekâ servisi anahtarı': bir('sk', '-ant-', H),
  'Stripe anahtarı': bir('sk', '_live_', H),
  'Slack anahtarı': bir('xo', 'xb-', H),
  'npm anahtarı': bir('np', 'm_', H),
  'Vercel anahtarı': bir('vc', 'p_', H),
  'Supabase gizli anahtarı': bir('sb', '_secret_', H),
  'Neon anahtarı': bir('np', 'g_', H),
  'SendGrid anahtarı': bir('S', 'G.', H.slice(0, 22), '.', H, H.slice(0, 7)),
  'Telegram bot anahtarı': bir('123456789', ':A', 'A', H.slice(0, 33)),
  'oturum ya da servis anahtarı (JWT)': jwt(bir('service', '_role')),
  'parolalı bağlantı adresi': bir('postgres', '://kasa:', H, '@', 'ep-ornek.example.com/db'),
};
const turler = (ad, icerik, ist) => dosyayiTara(ad, () => Buffer.from(icerik), ist).map((b) => b.tur);

function depo(is) {
  const d = mkdtempSync(join(tmpdir(), 'tara-')), g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'pipe' });
  const yaz = (y, s) => { mkdirSync(dirname(join(d, y)), { recursive: true }); writeFileSync(join(d, y), s); };
  const calis = (...a) => { const r = spawnSync(process.execPath, [TARA, ...a], { cwd: d, encoding: 'utf8' }); return { kod: r.status, yazi: r.stdout + r.stderr }; };
  try { g('init', '-q'); return is({ d, g, yaz, calis }); } finally { rmSync(d, { recursive: true, force: true }); }
}

test('her anahtar biçimi yakalanır ve satırı doğrudur', () => {
  for (const [tur, deger] of Object.entries(SAHTE)) {
    const b = dosyayiTara('not.md', () => Buffer.from(`bir\niki ${deger}\n`));
    assert.deepEqual(b.map((x) => [x.tur, x.satir]), [[tur, 2]], tur);
  }
  assert.deepEqual(turler('.env.example', bir('CRON_', 'SECRET=', H)), ['örnek ortam dosyasında dolu gizli alan']);
});

test('UTF-16 kaydedilmiş not da okunur', () => {
  const m = Buffer.from('\ufeff' + SAHTE['GitHub anahtarı'], 'utf16le');
  assert.equal(dosyayiTara('not.txt', () => m).length, 1);
  assert.equal(dosyayiTara('not.txt', () => Buffer.from(m).swap16()).length, 1);
});

test('zararsız yazılar bulgu sayılmaz', () => {
  for (const s of [jwt('anon'), 'postgres://${AD}:${PAROLA}@sunucu/db', 'class="task-list-item-with-a-long-name-here"', 'service_role anahtarını asla yazma', '-----BEGIN PRIVATE KEY----- satırını arar'])
    assert.deepEqual(turler('a.md', s), [], s.slice(0, 30));
  assert.deepEqual(turler('.env.example', 'CRON_SECRET=\nLOG_LEVEL=info\n'), []);
});

test('hassas adlar yakalanır, aynı sözcüğü taşıyan kaynak dosyaları geçer', () => {
  for (const ad of ['.env', 'a/.env.local', 'a/imza.jks', 'id_ed25519', 'credentials.json', 'Vercel Recovery Codes.txt', 'yedek-kodları.txt', 'Şifrelerim.TXT', 'ŞİFRELER.docx', 'GIRIS-BILGILERI.txt', 'parola listesi.xlsx', 'Kurtarma Kodları.png', 'şifreler/banka.txt', 'S\u0327ifre.txt'])
    assert.equal(turler(ad, 'x').length, 1, ad);
  for (const ad of ['.env.example', 'src/sifre-sifirla.tsx', 'parola-oyunu/index.html', 'js/token.js', 'yatakodasi.webp', 'kodlar.md', 'anahtar.js'])
    assert.deepEqual(turler(ad, 'x'), [], ad);
});

test('istisna yalnız o dosya, o tür ve o değer için geçerlidir', () => {
  const v = SAHTE['parolalı bağlantı adresi'], ist = [{ dosya: 'a.ts', tur: 'parolalı bağlantı adresi', ozet: ozet(v.replace(/\/db$/, '')) }];
  assert.deepEqual(turler('a.ts', v, ist), []);
  assert.equal(turler('b.ts', v, ist).length, 1);
  assert.equal(turler('a.ts', v.replace(H, H + 'x'), ist).length, 1);
});

test('depoda: Türkçe ve boşluklu adlar, eklenen dosyalar, değer yazılmaması', () => depo(({ g, yaz, calis }) => {
  yaz('temiz dosya.md', 'merhaba'); g('add', '-A');
  assert.equal(calis().kod, 0); assert.equal(calis('--eklenen').kod, 0);
  const ad = 'Çalışma "notları"/ğüşıöç İĞÜ.md';
  if (process.platform !== 'win32') {
    yaz(ad, SAHTE['GitHub anahtarı']);
    const t = calis(); assert.equal(t.kod, 1); assert.ok(t.yazi.includes(`${ad}:1`)); assert.ok(!t.yazi.includes(H.slice(0, 12)), 'değer ekrana yazıldı');
    assert.equal(calis('--eklenen').kod, 0, 'eklenmemiş dosya --eklenen ile sayılmaz');
    g('add', '-A'); yaz(ad, 'sonradan temizlendi');
    assert.equal(calis('--eklenen').kod, 1, 'eklenmiş hâle bakılmalı, diskteki hâle değil');
  }
  assert.equal(calis('--yanlis').kod, 2);
}));

test('git deposu yoksa temiz demez', () => {
  const d = mkdtempSync(join(tmpdir(), 'tara-'));
  try { assert.equal(spawnSync(process.execPath, [TARA], { cwd: d, env: { ...process.env, GIT_CEILING_DIRECTORIES: tmpdir() } }).status, 2); } finally { rmSync(d, { recursive: true, force: true }); }
});

test('.gitignore: parola notları dışarıda, kaynak dosyaları yedekte', () => depo(({ d, g }) => {
  copyFileSync(join(KOK, '.gitignore'), join(d, '.gitignore'));
  const disarida = (y) => { try { g('check-ignore', '-q', '--no-index', y); return true; } catch { return false; } };
  for (const y of ['.env', 'a/.env.local', 'sifreler.txt', 'Şifrelerim.docx', 'şifre', 'x/parola listesi.xlsx', 'Vercel Recovery Codes.txt', 'vercel-recovery-codes-1.txt', 'kurtarma_kodlari.png', 'sifreler/banka.txt', 'yeni.keystore', 'hesap.token', 'node_modules/a/sifre.js', 'a/next-env.d.ts'])
    assert.equal(disarida(y), true, y);
  for (const y of ['src/sifre-sifirla.tsx', 'parola-oyunu/index.html', 'parola-oyunu/ses/1.mp3', 'js/parola.js', 'sema/sifre.sql', 'content/case_secrets.json', '.env.example', 'lux/android/app/lux-debug.keystore'])
    assert.equal(disarida(y), false, y);
}));

test('bu depo temiz ve her istisna hâlâ gerekli', () => {
  const istisnalar = JSON.parse(readFileSync(join(dirname(TARA), 'istisnalar.json'), 'utf8'));
  assert.ok(istisnalar.every((i) => i.gerekce?.length > 15), 'istisnanın gerekçesi yazılmalı');
  assert.deepEqual(tara(KOK, { istisnalar }).bulgular.map((b) => `${b.dosya}:${b.satir} ${b.tur}`), []);
  assert.deepEqual(istisnalar.filter((i) => !i.kullanildi).map((i) => i.dosya), []);
});
