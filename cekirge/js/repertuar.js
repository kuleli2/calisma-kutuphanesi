// Açılış defterinin yolları. yan: b beyaz, e siyahla e4'e karşı, d siyahla d4'e karşı. Senin hamlelerin Stockfish ile denetlendi.
export const REPERTUAR = [
  { id: 'italyan', yan: 'b', ad: 'İtalyan', giris: 'İtalyan. Filin c4’e çıkar, oradan f7’ye bakar. Gerisi sabır.', yol: [
    { ad: 'Fil Fil’e karşı', hamle: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8 f1e1', soz: 'c3 küçük görünür, d4’ün biletidir. Bileti hemen kullanma.' },
    { ad: 'İki at', hamle: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8 f1e1 d7d6 a2a4', soz: 'Atına saldırdı diye telaş yok. d3 piyonu tutar, a4 yer açar.' },
    { ad: 'Sicilya’ya karşı', hamle: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1e2 e7e5 d4b3', soz: 'Ortayı açtık, atlar çıktı. b3’teki at sıkıcı görünür ama sağlam durur.' },
    { ad: 'Fransız’a karşı', hamle: 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6 a2a3', soz: 'e5 filini hapsetti. Şimdi tek işin zinciri beslemek.' },
    { ad: 'Caro-Kann’a karşı', hamle: 'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5 c1e3', soz: 'O filini erkenden çıkardı, sen yer kazandın. Acele eden yanar.' },
  ] },
  { id: 'londra', yan: 'b', ad: 'Londra', giris: 'Londra. Her şeye karşı aynı kuruluş. Tembel işi değil, tutumlu işi.', yol: [
    { ad: 'Düz yol', hamle: 'd2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 b1d2 e7e6 g1f3 f8d6 f4g3', soz: 'Önce fil dışarı, sonra e3. Ters yaparsan fil içeride kalır, bana da gelme.' },
    { ad: 'Vezir b6’ya gelirse', hamle: 'd2d4 d7d5 c1f4 c7c5 e2e3 b8c6 c2c3 d8b6 d1b3 c5c4 b3c2', soz: 'b2’ye göz dikti. Vezirle karşıla, kovalarsa c2’ye çekil.' },
    { ad: 'Şah kanadı fili', hamle: 'd2d4 g8f6 c1f4 g7g6 e2e3 f8g7 g1f3 e8g8 f1e2 d7d6 h2h3', soz: 'h3 filine kaçış deliği. Evden çıkarken anahtar almak gibi.' },
    { ad: 'Ağırbaşlı rakip', hamle: 'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 f8d6 f4g3 e8g8 f1d3 c7c5 c2c3', soz: 'Fil d3’te h7’ye bakar. Şimdilik yalnız bakar.' },
  ] },
  { id: 'vezirg', yan: 'b', ad: 'Vezir Gambiti', giris: 'Vezir Gambiti. Piyon veriyor gibi yapıyoruz. Yapıyoruz, vermiyoruz.', yol: [
    { ad: 'Reddederse', hamle: 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4', soz: 'Fil çekilir ama bağı bırakmaz. İnatçı fil iyi fildir.' },
    { ad: 'Alırsa', hamle: 'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1', soz: 'Piyonu tutamaz. Tutmaya çalışırsa daha çok şey bırakır.' },
    { ad: 'Slav’a karşı', hamle: 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3 b8d7 f1d3', soz: 'Taşlar sırayla çıkıyor. Heyecan arıyorsan yanlış masa.' },
    { ad: 'Şah-Hint’e karşı', hamle: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2', soz: 'Ortayı sana bıraktı. Hediye değil, ileride vuracak. Sağlam tut.' },
  ] },
  { id: 'e5', yan: 'e', ad: 'e5 ile karşılık', giris: 'e4’e e5. En eski cevap. Eski olmasının sebebi var, çalışıyor.', yol: [
    { ad: 'İtalyan’a karşı', hamle: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8', soz: 'Onun yaptığını yap. Bu bir kez işe yarar, burada yarıyor.' },
    { ad: 'İspanyol’a karşı', hamle: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6', soz: 'a6 file soru sorar: alacak mısın, gidecek misin? Hep gider.' },
    { ad: 'İskoç’a karşı', hamle: 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6', soz: 'b piyonuyla al. Ortaya doğru almak, adres sormadan bulmak gibidir.' },
    { ad: 'Şah Gambiti’ne karşı', hamle: 'e2e4 e7e5 f2f4 d7d5 e4d5 e5f4 g1f3 g8f6', soz: 'Hediyeye hediyeyle cevap ver. Ortalık karışır, ama onun planı bozulur.' },
    { ad: 'Koray’ın numarası', hamle: 'e2e4 e7e5 d1h5 b8c6 f1c4 g7g6 h5f3 g8f6', soz: 'Dört hamlede mat isteyene bu yeter. Yirmi beş yıl gecikti, olsun.' },
  ] },
  { id: 'carokann', yan: 'e', ad: 'Caro-Kann', giris: 'Caro-Kann. Önce c6, sonra d5. Duvar örmeden kavga etmeyenler için.', yol: [
    { ad: 'Klasik', hamle: 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6 g1f3 b8d7', soz: 'h6 filine yastık. Unutursan h5 gelir, fil gider.' },
    { ad: 'İlerlerse', hamle: 'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 b8d7', soz: 'Filini zincirden önce çıkar. Fransızların yapamadığı şey bu.' },
    { ad: 'Değişirse', hamle: 'e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 f1d3 b8c6 c2c3 g8f6 c1f4 c8g4', soz: 'g4’teki fil atı bağlar. Sakin konum, sakin kazanç.' },
    { ad: 'Atlar önden', hamle: 'e2e4 c7c6 g1f3 d7d5 b1c3 c8g4 h2h3 g4f3 d1f3 e7e6', soz: 'Fili verdin, duvar sağlam kaldı. Duvarını seven böyle yapar.' },
  ] },
  { id: 'fransiz', yan: 'e', ad: 'Fransız', giris: 'Fransız. e6, sonra d5. Bir fil içeride kalır, onunla barışman gerekir.', yol: [
    { ad: 'İlerlerse', hamle: 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6', soz: 'Zincire dipten vur, hep d4’e bak. Bütün oyun o kare.' },
    { ad: 'Klasik', hamle: 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7 g5e7 d8e7', soz: 'At geri çekildi, küsmedi. Sıradaki işin c5.' },
    { ad: 'Değişirse', hamle: 'e2e4 e7e6 d2d4 d7d5 e4d5 e6d5 g1f3 g8f6 f1d3 f8d6 e1g1 e8g8', soz: 'İçerideki fil serbest kaldı. Rakibin sana iyilik yaptı, belli etme.' },
    { ad: 'At d2’den gelirse', hamle: 'e2e4 e7e6 d2d4 d7d5 b1d2 c7c5 e4d5 e6d5 g1f3 b8c6', soz: 'Tek başına kalan d piyonu zayıf, taşların özgür. Değiş tokuş adil.' },
  ] },
  { id: 'slav', yan: 'd', ad: 'Slav', giris: 'd4’e Slav. d5’i c6 ile tut, filini dışarı al. Kısa tarif bu.', yol: [
    { ad: 'Ana yol', hamle: 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5 e2e3 e7e6', soz: 'Piyonu aldın, o geri alırken filin dışarı çıktı. Asıl istediğin buydu.' },
    { ad: 'Değişirse', hamle: 'd2d4 d7d5 c2c4 c7c6 c4d5 c6d5 b1c3 g8f6 c1f4 b8c6', soz: 'Simetrik oldu. Sıkıcı konumda önce sıkılan kaybeder.' },
    { ad: 'Kapalı oynarsa', hamle: 'd2d4 d7d5 c2c4 c7c6 b1c3 g8f6 e2e3 e7e6 g1f3 b8d7', soz: 'Fil bu sefer içeride bekliyor. Sırası gelince c4’ten başlarsın.' },
    { ad: 'Londra’ya karşı', hamle: 'd2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 b1d2 e7e6', soz: 'Hemen c5 vur. Londracılar rahatsız edilmeyi sevmez.' },
  ] },
  { id: 'sahhint', yan: 'd', ad: 'Şah-Hint', giris: 'Şah-Hint. Ortayı ona ver, sonra geri iste. Sabırlıysan. Değilsen Slav’a bak.', yol: [
    { ad: 'Ana yol', hamle: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6', soz: 'e5 ile kapıyı çaldın. O fil uyuyor sanıyorlar, uyumuyor.' },
    { ad: 'Fil g2’ye gelirse', hamle: 'd2d4 g8f6 c2c4 g7g6 g1f3 f8g7 g2g3 e8g8 f1g2 d7d6', soz: 'İkiniz de fili yandan çıkardınız. Şimdi e5’i hazırla, ortayı ona bedava bırakma.' },
    { ad: 'Londra’ya karşı', hamle: 'd2d4 g8f6 c1f4 g7g6 e2e3 f8g7 g1f3 e8g8 f1e2 d7d6', soz: 'Aynı kuruluş, başka rakip. Güzel yanı bu, ezber az.' },
  ] },
  { id: 'reddet', yan: 'd', ad: 'Gambiti Reddet', giris: 'Vezir gambitini reddet. e6, sağlam, biraz dar. Kemer gibi.', yol: [
    { ad: 'Ana yol', hamle: 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4 b7b6', soz: 'İçerideki file b7’den pencere aç. b6 bunun için.' },
    { ad: 'Değişirse', hamle: 'd2d4 d7d5 c2c4 e7e6 c4d5 e6d5 b1c3 g8f6 c1g5 c7c6', soz: 'Filinin yolu açıldı. c6 sıkı dursun diye.' },
    { ad: 'Fil g2’ye gelirse', hamle: 'd2d4 d7d5 c2c4 e7e6 g1f3 g8f6 g2g3 f8e7 f1g2 e8g8', soz: 'Önce rok. Ortayı sonra konuşursunuz.' },
    { ad: 'Londra’ya karşı', hamle: 'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 f8d6 f4g3 e8g8', soz: 'Filine fille bak. Değişirse iyi, değişmezse de iyi.' },
  ] },
];
