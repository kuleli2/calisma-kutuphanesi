// Rövanş: taşı rakipte kalmış oyunlar, eve dönmeden önce yeniden oynanabilir.
import { YOL } from '../js/yol.js'; import { kayit } from '../js/kayit.js';
// Rakibin adı, bölümde konuşan rakipten alınır; ikisinde rakip yerine başkası konuşur
export const rakipAdi = m => ({ 13: 'Napolyon', 29: 'Makine' })[m.bilgi.no] || m.MAC.metin.oneri[0].replace(/:\s*$/, '');
export const kalan = t => Object.keys(t).filter(n => t[n] === 'rakipte' && n < 36 && +n !== 30).map(Number).sort((a, b) => a - b);
export const rovansMaci = m => ({ ...m.MAC, ad: 'rovans-' + m.bilgi.no, fen: m.veri?.kayitliOyun?.fen || m.MAC.fen, hamleler: [], oturdu: true, araSoz: null, kritik: null, aldi: null, zarf: null, ara: null, kesif: 0, seyirci: false, birak: null });
export async function gec(o) {
  let suren = +(/^rovans-(\d+)$/.exec(kayit.mac?.ad)?.[1] || 0), sayfa = 0;
  if (!suren) {
    o.metniSil(); await o.bosalt(); await o.karart('ev');
    if (!kalan(kayit.taslar).length) return o.anlat(['Karanlık bir koridor. İki yanında masalar, hepsi boş. Kimsede taşın kalmamış.', 'Koridorun ucunda tanıdık bir kapı var.']);
    await o.anlat(['Karanlık bir koridor. İki yanında masalar, bazılarında lamba yanıyor.', 'Taşını alanlar oturmuş bekliyor. Acele eden yok.']);
  }
  for (;;) {
    const l = kalan(kayit.taslar); if (!suren) {
      if (!l.length) { await o.anlat(['Son lamba da sönüyor. Kimsede taşın kalmadı.', 'Koridorun ucunda tanıdık bir kapı var.']); return; }
      if (sayfa * 2 >= l.length) sayfa = 0; const g = l.slice(sayfa * 2, sayfa * 2 + 2); const ad = await Promise.all(g.map(async n => rakipAdi(await YOL.find(x => x.no === n).yukle()))); o.satir('Kimin masasına oturacaksın?');
      const c = await o.sec([...ad, ...(l.length > 2 ? ['Ötekiler'] : []), 'Eve dön']);
      if (c >= g.length) { if (l.length > 2 && c === g.length) { sayfa++; continue; } await o.anlat(['Lambalar arkanda yanık kalıyor. Koridorun ucunda tanıdık bir kapı var.']); return; }
      suren = g[c];
    }
    const m = await YOL.find(x => x.no === suren).yukle(), t = rovansMaci(m); o.metniSil(); o.donem(m.bilgi); if (m.veri?.cizim) o.sahne(m.veri.cizim); o.satir(`${rakipAdi(m)} yerini hiç değiştirmemiş. Taşın masanın ortasında duruyor.`);
    const r = await o.mac(t); o.metniSil();
    if (r.sonuc === 'kazandi') { o.satir('Taşını kendisi uzatıyor.'); o.tasVer(suren, 'saglam'); } else if (r.sonuc === 'berabere') { o.satir('Taşı ortadan ayırıyor, yarısını veriyor.'); o.tasVer(suren, 'yarim'); } else o.satir('Taş onda kalıyor. Sandalyen boş, istersen yine oturursun.');
    suren = 0;
  }
}
