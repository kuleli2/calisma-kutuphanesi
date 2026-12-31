// Açık hesap: seni yenen rakip unutmaz. Geçmiş, arşivdeki oyunlardan okunur; ayrıca bir yere yazılmaz.
import { RAKIPLER } from './rakipler.js'; import { acilisAdi } from './acilis.js';
export function gecmisi(arsiv, ad) { const l = arsiv.filter(r => r.rakip === ad); return { l, g: l.filter(r => r.sonuc === 1).length, k: l.filter(r => r.sonuc === 0).length, b: l.filter(r => r.sonuc === .5).length, son: l.at(-1) || null }; }
// Son oyunu ona kaybettiklerin içinde en çok yenilen, eşitse en yeni
export function ezeli(arsiv) { return RAKIPLER.filter(r => r.id !== 'koray').map(r => ({ r, ...gecmisi(arsiv, r.ad) })).filter(x => x.son?.sonuc === 0).sort((a, b) => b.k - b.g - (a.k - a.g) || b.son.t - a.son.t)[0] || null; }
const hamle = r => Math.ceil(r.hamleler.length / 2), biri = (l, rast) => l[Math.floor(rast() * l.length)];
export function selam(h, rast = Math.random) {
  if (!h.son) return null; const n = hamle(h.son), a = acilisAdi(h.son.hamleler), l = h.son.sonuc === 0 ? [`Yine sen. Geçen sefer ${n} hamle dayanmıştın.`, `${n}. hamlede biten oyunu hatırlıyorum. Sen de hatırlıyorsundur.`, 'Geçen oyunumuzu arkadaşlara anlattım. Adını vermedim.', h.k > 1 && `Aramızda ${h.k}–${h.g}. Saymayı sen mi yaparsın, ben mi?`, a && `Geçen sefer ${a} oynamıştık. Yine aynısı mı?`]
    : h.son.sonuc === 1 ? ['Geçen oyunu evde baştan oynadım. Bu sefer hazırım.', 'Beni yenmiştin. Unutmadım, kızmadım da. Buyur otur.', `Geçen sefer ${n}. hamlede el sıkışmıştık. Hatayı buldum, haberin olsun.`, h.g > 1 && `${h.g} kez yendin beni. Bu sayı böyle durmaz.`] : ['Yarım kalmış işimiz var.', `Geçen sefer ${n} hamle uğraştık, kimse kazanmadı. Bugün biri kazansın.`];
  return biri(l.filter(Boolean), rast);
}
// Oyundan sonra, o oyun arşive girmeden önceki geçmişle
export function vedasi(h, sonuc) { if (h.son?.sonuc !== 0) return null; return sonuc === 1 ? h.k > 1 ? 'Tamam. Bunca oyundan sonra hak ettin. Hesap kapandı.' : 'Tamam, bu sefer sen. Hesap kapandı.' : sonuc === 0 ? `Bir daha. ${h.k + 1} oldu.` : 'Berabere. Hesap açık kaldı.'; }
