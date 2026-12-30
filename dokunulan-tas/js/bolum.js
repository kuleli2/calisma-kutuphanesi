// Bölüm kalıbı: varış → oyun → sonuç (gerekirse yan yol) → kapanış → gerçekte ne oldu. Bölüm dosyası yalnız kendi içeriğini verir.
// Kısa yazılmış sözleri konuşanlarıyla eşler: u usta, r rakip; geri kalanı anlatıdır
export const sozler = (u, r, m) => { const k = (a, x) => x && [a + ': ', x], o = { ...m }; for (const x of ['sor', 'vazgec', 'ayni', 'red', 'kabul']) if (m[x]) o[x] = [].concat(m[x]).map(y => k(u, y)); for (const x of ['oneri', 'erken', 'olmaz']) if (m[x]) o[x] = k(r, m[x]); if (m.parlak) o.parlak = [m.parlak]; return o; };
export const kur = v => async o => {
  const { mac, yan, sonuc, no } = v; o.sahne(v.cizim);
  if (!o.suren(mac.ad) && !o.suren(yan.mac.ad)) { o.diz(mac.fen, mac.ben < 0, mac.kural); if (v.once) await v.once(o); await o.anlat(v.giris); }
  const r = o.suren(yan.mac.ad) ? { sonuc: 'cabuk' } : await o.mac(mac); let tas;
  await o.anlat(sonuc[r.sonuc]);
  if (r.sonuc === 'kazandi') tas = 'saglam'; else if (r.sonuc === 'berabere') tas = 'yarim'; else if (r.sonuc === 'terk') tas = 'yok';
  else if (r.sonuc === 'direndi') { await o.kirilma(r, mac.ben < 0, v.kirilma); o.tavsiyeEkle(no); tas = 'catlak'; }
  else { o.metniSil(); await o.anlat(yan.giris); const y = await o.mac({ ...mac, araSoz: null, kritik: null, aldi: null, zarf: null, ara: null, kesif: 0, hamleler: [], oturdu: true, ...yan.mac, metin: { ...mac.metin, ...yan.mac.metin } }); const k = y.sonuc === 'kazandi'; await o.anlat(k ? yan.kazan : yan.kayip); tas = k ? 'catlak' : 'rakipte'; }
  o.tasVer(no, tas); o.metniSil(); await o.anlat(v.kapanis);
  if (await o.sec(['Geç', 'Gerçekte ne oldu?'])) { o.metniSil(); v.gercek.forEach(o.satir); if (v.kayitliOyun) await o.izlet({ ...v.kayitliOyun, kural: mac.kural, ters: mac.ben < 0, ara: 700 }); await o.sec(['Devam']); }
};
