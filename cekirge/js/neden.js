// Hatanın adını koyar: hamlenin neden kötü olduğunu taşlara bakarak düz cümleyle anlatır.
import { nereden, nereye, kareAdi, P, A, V, S, K } from './kurallar.js';
const D = [0, 1, 3, 3, 5, 9, 99];
const SENIN = ['', 'piyonun', 'atın', 'filin', 'kalen', 'vezirin', 'şahın'], SENI = ['', 'piyonunu', 'atını', 'filini', 'kaleni', 'vezirini', 'şahını'];
const AD = ['', 'piyon', 'at', 'fil', 'kale', 'vezir', 'şah'], ADI = ['', 'piyonu', 'atı', 'fili', 'kaleyi', 'veziri', 'şahı'], ADLA = ['', 'piyonla', 'atla', 'fille', 'kaleyle', 'vezirle', 'şahla'];
const EK = { de: ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de'], e: ['', 'e', 'ye', 'e', 'e', 'e', 'ya', 'ye', 'e'], i: ['', 'i', 'yi', 'ü', 'ü', 'i', 'yı', 'yi', 'i'], den: ['', 'den', 'den', 'ten', 'ten', 'ten', 'dan', 'den', 'den'] };
export const kareEk = (k, ek) => { const a = kareAdi(k); return `${a}’${EK[ek][+a[1]]}`; };
export const hamleSoz = (k, h) => { // "atı f3’e", "fille f7’yi al"
  const t = Math.abs(k.t[nereden(h)]), m = nereye(h);
  if (t === S && Math.abs((nereden(h) & 7) - (m & 7)) === 2) return m > nereden(h) ? 'kısa rok' : 'uzun rok';
  return k.t[m] ? `${ADLA[t]} ${kareEk(m, 'deki').replace('undefined', '')}${AD[Math.abs(k.t[m])]} almak` : `${ADI[t]} ${kareEk(m, 'e')} sürmek`;
};
EK.deki = ['', 'deki ', 'deki ', 'teki ', 'teki ', 'teki ', 'daki ', 'deki ', 'deki '];

// Sırası gelen tarafın m karesindeki taşı almasının net kazancı
export function takas(k, m, kat = 0) {
  if (kat > 8) return 0;
  const l = k.sozde(true).filter(h => nereye(h) === m && k.t[m]).sort((a, b) => D[Math.abs(k.t[nereden(a)])] - D[Math.abs(k.t[nereden(b)])]);
  for (const h of l) { const d = D[Math.abs(k.t[m])]; if (!k.oyna(h)) continue; const s = d - takas(k, m, kat + 1); k.geri(); return Math.max(0, s); }
  return 0;
}
// c hamlesinden sonra o taşın aynı anda vurduğu değerli hedefler
function catal(k, c) {
  const m = nereye(c); if (!k.oyna(c)) return [];
  const r = -k.sira, t = Math.abs(k.t[m]), o = [];
  const guvende = !takas(k, m);
  k.sira = r; const vur = k.sozde().filter(h => nereden(h) === m && k.t[nereye(h)]).map(nereye); k.sira = -r; // yalnız saldırı haritası
  if (guvende) for (const v of vur) { const x = Math.abs(k.t[v]); if (x > P && (D[x] > D[t] || x === S || !k.tehdit(v, -r))) o.push(v); }
  k.geri(); return o;
}
const matKac = p => { const n = 30000 - Math.abs(p); return n < 45 ? Math.max(1, Math.ceil(n / 2)) : 0; };

// k: hamleden önceki konum; h oynanan, iyi en iyi hamle; c rakibin cevabı; en ve p oynayanın gözünden puan
export function neden(k, { h, iyi, c, en, p }) {
  const r = k.sira, n = nereden(h), m = nereye(h), t = Math.abs(k.t[n]), hamleNo = k.no, oklar = c ? [[nereden(c), nereye(c)]] : [];
  const don = (tema, metin, ok = oklar) => ({ tema, metin, oklar: ok });
  if (p < -25000 && en > -25000) { const x = matKac(p); return don('mat-yedin', x === 1 ? 'Bu hamleden sonra tek hamlede matsın.' : x ? `Bu hamleden sonra ${x} hamlede mat geliyor.` : 'Bu hamleden sonra zorunlu mat var.'); }
  if (en > 25000 && p < 25000) { const x = matKac(en); return don('mat-kacti', x === 1 ? 'Tek hamlede mat vardı.' : x ? `${x} hamlede mat vardı.` : 'Zorunlu mat vardı.', iyi ? [[nereden(iyi), nereye(iyi)]] : []); }
  if (c && k.oyna(h)) {
    const cm = nereye(c), av = Math.abs(k.t[cm]), kazanc = av ? takas(k, cm) : 0, ct = catal(k, c); k.geri();
    if (av && kazanc >= 1 && !(k.t[m] && cm === m && D[Math.abs(k.t[m])] >= kazanc)) {
      if (cm === m && t !== P) return don('asili', `${SENIN[t][0].toLocaleUpperCase('tr') + SENIN[t].slice(1)} ${kareEk(m, 'de')} ${kazanc >= D[t] ? 'karşılıksız gidiyor' : 'daha ucuz bir taşa gidiyor'}.`);
      const x = k.t[cm]; if (x * r > 0) {
        k.sira = -r; const eski = takas(k, cm); k.sira = r;
        if (!eski) return don('koruma', `${kareEk(cm, 'deki')}${SENIN[av]} artık korunmuyor; bu hamle korumayı bozdu.`);
        return don('asili', `${kareEk(cm, 'deki')}${SENIN[av]} zaten tehdit altındaydı, sen başka yere baktın.`);
      }
    }
    if (ct.length > 1) { const s = ct.sort((a, b) => D[Math.abs(k.t[b])] - D[Math.abs(k.t[a])]).slice(0, 2).map(v => { const y = Math.abs(k.t[v] || (v === m ? k.t[n] : 0)); return y ? SENI[y] : 'taşını'; }); return don('catal', `Rakip ${kareEk(cm, 'e')} gelip ${s[0]} ve ${s[1]} aynı anda vuruyor.`, [[nereden(c), cm], ...ct.slice(0, 2).map(v => [cm, v])]); }
  }
  if (iyi && k.t[nereye(iyi)] && nereye(iyi) !== m) { const g = takas(k, nereye(iyi)); if (g >= 1) return don('kacan', `${kareEk(nereye(iyi), 'deki')}${AD[Math.abs(k.t[nereye(iyi)])]} alınabiliyordu.`, [[nereden(iyi), nereye(iyi)]]); }
  if (iyi) { const ct = catal(k, iyi); if (ct.length > 1) return don('kacan-catal', `${kareEk(nereye(iyi), 'de')} iki taşa birden vuran bir hamle vardı.`, [[nereden(iyi), nereye(iyi)], ...ct.slice(0, 2).map(v => [nereye(iyi), v])]); }
  const bas = r > 0 ? 0 : 56;
  if (hamleNo <= 12) {
    if (t === V && hamleNo <= 8) return don('erken-vezir', 'Vezir erken çıktı; rakip onu kovalarken bedava taş çıkaracak.');
    if (t === S && Math.abs(n - m) !== 2 && k.rok) return don('sah', 'Şah yürüyünce rok hakkı gitti.');
    if (t !== P && t !== S && k.gecmis.some((g, i) => (k.gecmis.length - i) % 2 === 0 && nereye(g.h) === n && k.t[n])) return don('gelisim', 'Aynı taşı ikinci kez oynadın, ötekiler hâlâ evde.');
  }
  if (t === P && k.sah[r] >> 3 === bas >> 3 && Math.abs((k.sah[r] & 7) - (n & 7)) < 2 && Math.abs((k.sah[r] & 7) - 3.5) > 1) return don('sah', 'Şahının önündeki duvardan bir tuğla çektin.');
  if (t === P && k.t.reduce((a, x) => a + (Math.abs(x) > P && Math.abs(x) < S ? D[Math.abs(x)] : 0), 0) < 20) return don('oyunsonu', 'Oyunsonunda piyon hamlesi geri alınmaz; burada tempo önemliydi.');
  return don('plan', 'Tek hamlede batmıyor ama konumun gözle görülür kötüleşiyor.');
}
export const TEMA = { 'mat-yedin': 'Mat tehdidini görmeme', 'mat-kacti': 'Kaçan mat', asili: 'Açıkta bırakılan taş', koruma: 'Korumayı bozma', catal: 'Çatala düşme', kacan: 'Alınmayan taş', 'kacan-catal': 'Kaçan çatal', 'erken-vezir': 'Erken çıkan vezir', sah: 'Şah güvenliği', gelisim: 'Geç gelişim', oyunsonu: 'Oyunsonu tekniği', plan: 'Plansız hamle' };
