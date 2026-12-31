// İnceleme: oynanan hamlelerde gezme ve tahtada başka hamle deneme. Çalışma oyununda ve raporda aynı araç kullanılır.
import { Konum, yaz, nereden, nereye } from './kurallar.js'; import { tart } from './beyin.js'; import { kayipYuzde } from './seviye.js'; import { NOT, notla } from './rapor.js'; import { neden } from './neden.js'; import { dugme } from './arac.js';
export const durum = p => p > 25000 ? 'Mat yolun açık.' : p > 500 ? 'Kazanç senin.' : p > 150 ? 'Öndesin.' : p > 50 ? 'Biraz iyisin.' : p >= -50 ? 'Durum dengede.' : p >= -150 ? 'Rakip biraz iyi.' : p >= -500 ? 'Geridesin.' : p >= -25000 ? 'Konum kayıp.' : 'Mat oluyorsun.';
export const dizi = l => { const k = new Konum(); for (const y of l) k.oyna(k.bul(y)); return k; };
// acik: rapordan girildi, saklanacak bir şey yok. Oyun sürerken henüz oynanmamış hamle tartılmaz.
// bil(j): j hamle sonraki konumun bilinen puanı. ustun(p): üstünlük çubuğunu günceller. Dönen: { yer, buradan }
export async function incele({ tahta, islem, soyle, hamleler, ben, yer = hamleler.length, acik = false, bil = () => null, don, rakipAd = 'Rakip', ustun = () => {}, gor = () => {}, canli }) {
  const n = hamleler.length, bellek = new Map(); let i = yer, dal = [], sira = 0;
  const olc = (l, ana) => { const b = ana && bil(l.length); if (b) return b; const a = l.join(); if (!bellek.has(a)) bellek.set(a, tart(undefined, l, { dugum: 60000 })); return bellek.get(a); };
  const anlat = async l => {
    const bu = ++sira; if (!l.length) { soyle('Başlangıç. Taşlara dokunup kendi hamleni de deneyebilirsin.'); const s = await olc(l, true); if (bu === sira && canli()) ustun(s.puan); return; }
    const j = l.length - 1, once = dizi(l.slice(0, j)), h = once.bul(l[j]), deneme = dal.length > 0, bas = `${Math.floor(j / 2) + 1}. ${deneme ? 'Deneme' : (j % 2 ? -1 : 1) === ben ? 'Sen' : rakipAd}: ${once.soyle(h)}.`;
    if (!acik && i === n) { ustun(null); return soyle(deneme ? `${bas} Bunu daha oynamadın. Önce sen karar ver, sonra konuşuruz.` : 'Şu anki konum. Geri bas, birlikte bakalım.'); }
    soyle(bas + ' Bakıyorum…', true); const A = await olc(l.slice(0, j), j <= i), B = await olc(l, !deneme); if (bu !== sira || !canli()) return;
    ustun(j % 2 ? B.puan : -B.puan); const sonra = -B.puan, kayip = l[j] === A.iyi || !A.iyi ? 0 : kayipYuzde(A.puan, sonra), iyi = kayip >= 9 ? once.bul(A.iyi) : null, benim = (j % 2 ? -1 : 1) === ben, r = benim ? sonra : -sonra; let ek = '';
    if (iyi) { const k = dizi(l), c = B.iyi ? k.bul(B.iyi) || 0 : 0, x = neden(once, { h, iyi, c, en: A.puan, p: sonra }); if (benim) ek = ' ' + x.metin; if (deneme) { if (c) { ek += ` Cevabı: ${k.soyle(c)}.`; tahta.oklar([[nereden(c), nereye(c)]]); } } else { ek += ` Doğrusu: ${once.soyle(iyi)}.`; tahta.oklar([[nereden(iyi), nereye(iyi)]], 'mavi'); } }
    soyle(`${bas} ${NOT[notla(kayip)]}.${ek} ${B.bitti ? (B.bitti.kazanan ? 'Mat.' : 'Berabere.') : durum(r)}`);
  };
  for (;;) {
    const l = [...hamleler.slice(0, i), ...dal], k = dizi(l), son = k.gecmis.at(-1); tahta.kur(k, ben < 0); gor(k); if (son) tahta.isaret('son', nereden(son.h), nereye(son.h)); anlat(l).catch(x => { console.error(x); soyle('Bu konum tartılamadı.'); });
    const iptal = new AbortController(); let istek = ''; const tus = (ad, a, s = '', kapali = false) => dugme(ad, () => { istek = a; iptal.abort(); }, s, { disabled: kapali });
    islem.replaceChildren(tus('Geri', 'geri', '', !l.length), ...(dal.length ? [tus('Denemeyi sil', 'sil')] : [tus('İleri', 'ileri', '', i >= n)]), ...(!acik && !dal.length && i < n && k.sira === ben ? [tus('Buradan oyna', 'buradan')] : []), tus(don, 'don', 'ana'));
    const h = await tahta.iste({ sinyal: iptal.signal }); if (!canli()) return null;
    if (h !== null) { await tahta.oyna(h); if (!canli()) return null; const y = yaz(h); if (!dal.length && y === hamleler[i]) i++; else dal.push(y); continue; }
    if (istek === 'geri') { if (dal.length) dal.pop(); else i--; } else if (istek === 'ileri') i++; else if (istek === 'sil') dal = []; else { sira++; return { yer: i, buradan: istek === 'buradan' }; }
  }
}
