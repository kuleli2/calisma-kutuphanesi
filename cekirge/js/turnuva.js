// Turnuvalar: yerler gerçek, turnuvalar ve oyuncular kurgu. Herkes herkesle bir kez oynar.
import { RAKIPLER, rakip } from './rakipler.js';
export const KADEME = ['Mahalle', 'İlçe', 'İl', 'Bölge', 'Ülke', 'Kıta', 'Dünya'];
// taban: başvuru için puan; bant: rakiplerin puan aralığı. Üst kademeler gerçekten yüksek puan ister.
export const BASAMAK = [{ taban: 0, bant: [400, 800] }, { taban: 600, bant: [650, 1000] }, { taban: 850, bant: [850, 1250] }, { taban: 1100, bant: [1100, 1500] }, { taban: 1350, bant: [1350, 1800] }, { taban: 1650, bant: [1650, 2100] }, { taban: 1950, bant: [1950, 2450] }];
export const TEMPO = { klasik: { ad: 'Klasik', dk: 25, ek: 10 }, hizli: { ad: 'Hızlı', dk: 10, ek: 5 }, yildirim: { ad: 'Yıldırım', dk: 5, ek: 3 } };
const t = (id, kademe, ad, yer, tempo, n, gider, odul, bilgi) => ({ id, kademe, ad, yer, tempo, n, gider: { kayit: gider[0], yol: gider[1], yatak: gider[2] }, odul, bilgi });
export const TURNUVALAR = [
  t('cay', 0, 'Çınaraltı Turnuvası', 'Çay bahçesi', 'hizli', 4, [0, 0, 0], [300, 150, 50], ['Türkçedeki “satranç” sözü Sanskritçe “çaturanga”dan, Farsça ve Arapça üzerinden gelir. Anlamı dört kol: piyade, süvari, fil, savaş arabası.', 'Bu turnuvada kayıt parası yok. Para biterse yine buraya gelirsin.']),
  t('berber', 0, 'Berber Nuri Yıldırımı', 'Berber dükkânı', 'yildirim', 4, [50, 0, 0], [450, 200, 75], ['Çift kadranlı satranç saati ilk kez 1883 Londra turnuvasında kullanıldı. Ondan önce bir hamleye saatlerce bakanlar vardı.', 'Yıldırımda süre de taştır: bitince kaybedersin.']),
  t('kiraat', 0, 'Köşe Kıraathanesi Kupası', 'Mahalle kıraathanesi', 'klasik', 4, [100, 0, 0], [700, 300, 100], ['16. yüzyıl tarihçisi Peçevi, İstanbul’da ilk kahvehanelerin 1550’lerde açıldığını yazar. İnsanlar oralarda kitap okur, tavla ve satranç oynardı.']),
  t('kadikoy', 1, 'Moda Sahil Turnuvası', 'Kadıköy, İstanbul', 'hizli', 4, [120, 40, 0], [1100, 500, 200], ['Kadıköy’ün eski adı Khalkedon. Herodot, burayı kuranlara “kör” dendiğini aktarır: karşı kıyıdaki yarımada dururken burayı seçmişler.', 'Satrançta da olur bu. Güzel hamleyi görürsün, karşıdakini görmezsin.']),
  t('odunpazari', 1, 'Odunpazarı Yıldırımı', 'Eskişehir', 'yildirim', 4, [100, 120, 0], [1200, 550, 200], ['Lületaşı Eskişehir çevresinde çıkar. Yeni çıktığında yumuşaktır, bıçakla oyulur, kurudukça sertleşir. Pipo da olur, satranç takımı da.']),
  t('safranbolu', 1, 'Safranbolu Konak Turnuvası', 'Safranbolu', 'klasik', 4, [120, 150, 100], [1700, 800, 300], ['Safranbolu 1994’ten beri UNESCO Dünya Mirası listesinde. Eski evlerde pencereler komşunun manzarasını kapatmayacak biçimde yerleştirildiği anlatılır.', 'Adını safrandan alır. Bir kilo safran için yüz binin üstünde çiçek toplanır.']),
  t('ankara', 2, 'Kale İçi İl Birinciliği', 'Ankara', 'klasik', 6, [250, 200, 200], [3200, 1500, 700], ['Ankara 13 Ekim 1923’te başkent oldu. Tiftik keçisinin bütün dünyadaki adı “Angora”, şehrin eski adından gelir.']),
  t('konya', 2, 'Konya Hızlı Birinciliği', 'Konya', 'hizli', 6, [250, 250, 150], [3000, 1400, 600], ['Konya’nın güneydoğusundaki Çatalhöyük yaklaşık dokuz bin yıl önce kuruldu. Evler bitişikti, sokak yoktu; kapı yerine damdaki delikten merdivenle inilirdi.']),
  t('trabzon', 2, 'Trabzon Fırtına Yıldırımı', 'Trabzon', 'yildirim', 6, [200, 350, 150], [2900, 1300, 600], ['Sümela Manastırı, Altındere vadisinde vadi tabanından yaklaşık üç yüz metre yukarıda, kayaya yaslanır.', 'Yüksekten bakmak iyidir. Tahtaya da arada bir ayağa kalkıp bak.']),
  t('izmir', 3, 'Ege Bölge Şampiyonası', 'İzmir', 'klasik', 6, [450, 350, 400], [6000, 2800, 1200], ['İzmir’in antik adı Smyrna. Kentin ortasındaki agora MS 178 depreminde yıkıldı, imparator Marcus Aurelius’un desteğiyle yeniden yapıldı.']),
  t('antep', 3, 'Güneydoğu Bölge Kupası', 'Gaziantep', 'hizli', 6, [450, 450, 300], [5800, 2600, 1100], ['Zeugma Mozaik Müzesi’ndeki “Çingene Kızı” mozaiğinin yalnız yüzü kalmıştır. Eksik parçaları ABD’den 2018’de geri döndü.', 'Gaziantep 2015’te UNESCO’nun gastronomi şehirleri ağına girdi.']),
  t('turkiye', 4, 'Türkiye Şampiyonası', 'İstanbul', 'klasik', 6, [900, 400, 900], [13000, 6000, 2600], ['İstanbul satranç olimpiyatına iki kez ev sahipliği yaptı: 2000 ve 2012.', 'Vezirin bugünkü gibi uçmadığı eski satrançta taş tek kare çapraz giderdi. Osmanlı’da uzun süre o oyun oynandı.']),
  t('erzurum', 4, 'Türkiye Yıldırım Şampiyonası', 'Erzurum', 'yildirim', 6, [800, 700, 600], [12000, 5500, 2400], ['Erzurum yaklaşık 1.900 metre yükseklikte. 2011 Kış Üniversite Oyunları burada yapıldı.', 'Oltu taşı siyahtır ve hafiftir; çünkü taş sayılmaz, fosilleşmiş ağaçtır.']),
  t('budapeste', 5, 'Avrupa Klasik Turnuvası', 'Budapeşte', 'klasik', 8, [2000, 2200, 2000], [32000, 15000, 7000], ['Széchenyi kaplıcasında insanlar göğüslerine kadar sıcak suda satranç oynar.', 'Polgár kardeşler bu şehirden. Judit Polgár 2002’de Moskova’da, hızlı bir oyunda Kasparov’u yendi.']),
  t('valensiya', 5, 'Avrupa Hızlı Turnuvası', 'Valensiya', 'hizli', 8, [1900, 2600, 1800], [30000, 14000, 6500], ['Bugünkü güçlü vezir 15. yüzyılın sonunda, büyük olasılıkla bu şehirde doğdu. Valensiyalı üç şair o kurallarla oynanan bir oyunu şiire döktü: Scachs d’amor.']),
  t('semerkant', 6, 'Dünya Hızlı Turnuvası', 'Semerkant', 'hizli', 8, [4000, 4500, 3000], [70000, 32000, 15000], ['Timur’un başkenti. Dünya Hızlı ve Yıldırım Şampiyonası 2023’te burada oynandı.', 'Eski bir rivayete göre Timur 110 kareli büyük bir satranç oynardı; içinde deve, zürafa ve savaş makinesi vardı.']),
  t('buenos', 6, 'Dünya Yıldırım Turnuvası', 'Buenos Aires', 'yildirim', 8, [4000, 7000, 3000], [75000, 35000, 16000], ['Alekhine 1927’de Capablanca’yı bu şehirde yendi. Maç 34 oyun sürdü, 25’i berabere bitti.']),
  t('reykjavik', 6, 'Dünya Klasik Finali', 'Reykjavik', 'klasik', 8, [6000, 8000, 5000], [150000, 60000, 25000], ['Fischer ile Spassky 1972’de bu şehirde oynadı. Fischer ilk oyunu kaybetti, ikincisine hiç çıkmadı, yine de şampiyon oldu.', 'Son turda karşına kimin çıkacağını biliyorsun.']),
];
export const turnuva = id => TURNUVALAR.find(x => x.id === id);
export const giderToplam = x => x.gider.kayit + x.gider.yol + x.gider.yatak;
// Dönüşte biriken ev faturaları
export const FATURA = [0, 60, 120, 250, 500, 1000, 1500];
export const beklenen = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));

// Kademe açık mı: yeterli puan ve bir önceki kademede ilk iki
export const kademeAcik = (kd, puan, dereceler) => kd === 0 || (puan >= BASAMAK[kd].taban && dereceler[kd - 1] >= 1);

// Berger eşlemesi. 0 oyuncunun kendisidir. Her tur [beyaz, siyah] çiftleri.
export function eslesme(n) {
  const o = [], d = Array.from({ length: n - 1 }, (_, i) => i);
  for (let t = 0; t < n - 1; t++) {
    const tur = []; const c = d.map(x => (x + t) % (n - 1));
    tur.push(t % 2 ? [n - 1, c[0]] : [c[0], n - 1]);
    for (let i = 1; i < n / 2; i++) { const a = c[i], b = c[n - 1 - i]; tur.push(i % 2 ? [b, a] : [a, b]); }
    o.push(tur);
  }
  return o;
}
// hesap: açık hesabın olan rakip; kademesi tutuyorsa listeye girer
export function baslat(id, puan, rast = Math.random, hesap = '') {
  const tr = turnuva(id), [lo, hi] = BASAMAK[tr.kademe].bant, havuz = RAKIPLER.filter(x => x.kademe === tr.kademe && x.id !== 'koray').sort(() => rast() - .5).slice(0, tr.n - 1);
  if (id === 'berber' && !havuz.some(x => x.id === 'nuri')) havuz[0] = rakip('nuri');
  const h = rakip(hesap); if (h && h.kademe === tr.kademe && h.id !== 'koray' && !havuz.includes(h)) havuz[havuz[0].id === 'nuri' ? 1 : 0] = h;
  const final = id === 'reykjavik'; if (final) havuz[havuz.length - 1] = rakip('koray');
  const orta = Math.max(lo, Math.min(hi, puan)), yay = (hi - lo) / 3;
  const oyuncular = [{ id: 'ben', puan }, ...havuz.map(x => ({ id: x.id, puan: Math.round(Math.max(lo - 50, Math.min(hi + 80, orta + x.fark * yay)) / 10) * 10 }))];
  let turlar = eslesme(tr.n);
  if (final) { const s = turlar.findIndex(t => t.some(c => c.includes(0) && c.includes(tr.n - 1))); turlar.push(...turlar.splice(s, 1)); }
  return { id, oyuncular, turlar, tur: 0, sonuc: turlar.map(() => []), bitti: false };
}
export const benimMac = t => { const c = t.turlar[t.tur]?.find(x => x.includes(0)); return c && { beyaz: c[0] === 0, rakip: t.oyuncular[c[0] === 0 ? c[1] : c[0]] }; };
// s: benim puanım (1, .5, 0). Öteki masalar puan farkına göre sonuçlanır.
export function turBitir(t, s, rast = Math.random) {
  t.sonuc[t.tur] = t.turlar[t.tur].map(([a, b]) => {
    if (a === 0) return s; if (b === 0) return 1 - s;
    const e = beklenen(t.oyuncular[a].puan + 20, t.oyuncular[b].puan), ber = .22 * (1 - Math.abs(e - .5)), x = rast(); return x < e - ber / 2 ? 1 : x < e + ber / 2 ? .5 : 0;
  });
  t.tur++; if (t.tur >= t.turlar.length) t.bitti = true; return t;
}
// Puan, eşitlikte Sonneborn-Berger, o da eşitse kendi aralarındaki oyun
export function cetvel(t) {
  const n = t.oyuncular.length, p = Array(n).fill(0), sb = Array(n).fill(0), ara = Array.from({ length: n }, () => ({}));
  t.sonuc.forEach((l, i) => l.forEach((s, j) => { const [a, b] = t.turlar[i][j]; p[a] += s; p[b] += 1 - s; ara[a][b] = s; ara[b][a] = 1 - s; }));
  for (let a = 0; a < n; a++) for (const [b, s] of Object.entries(ara[a])) sb[a] += s * p[b];
  return t.oyuncular.map((o, i) => ({ ...o, i, p: p[i], sb: sb[i] })).sort((x, y) => y.p - x.p || y.sb - x.sb || (ara[y.i][x.i] ?? .5) - (ara[x.i][y.i] ?? .5) || y.puan - x.puan);
}
