// 1. bölüm: Dört Kol. Rivayet ve kurgu. Hint oyununun kuralları kesin bilinmediği için şatranç kuralları kullanılır.
export const bilgi = { no: 1, ad: 'Dört Kol', yer: 'Kuzey Hindistan', yil: '600’ler', tema: 'hint', takim: 'hint' };

// Kâtip, alınan her taşta dört kare ilerler: karedeki buğday 2^(kare-1).
export const bugday = kare => (1n << BigInt(kare - 1)).toLocaleString('tr');
const KATIP = ['Avucuma sığıyor.', 'Bir kâse getirin.', 'Kâse yetmedi, çuval getirin.', 'Bu bir çuval. Gülmeyi bırakıyorum.', 'Arabaları çağırdım.', 'Birinci ambar boşaldı, efendim.', 'Komşu şehre haber saldım.', 'Efendim, bu kadar buğday yok.'];

export const MAC = {
  ad: 'hint', fen: '2bqk1nr/pp4pp/2n1p3/2p5/2P5/2N1P3/PP4PP/2BQK1NR w - - 0 1', kural: 'eski', ben: 1, hamleler: [], oturdu: true, sure: 700, pes: -320, sinir: 40,
  rakip: { deger: { 2: 380 }, pay: 45, dalgin: .1 }, // Acemi Raca: atları sever, tehdidi geç görür
  aldi: (tas, kacinci) => kacinci <= 8 ? ['Kâtip: ', `${kacinci * 4}. kare, ${bugday(kacinci * 4)} tane. ${KATIP[kacinci - 1]}`] : null,
  metin: {
    oneri: ['Raca: ', 'İki ordu da yoruldu. Barışalım mı?'], erken: ['Raca: ', 'Daha toz kalkmadı, konuk.'], olmaz: ['Raca: ', 'Hayır. Bunun sonunu görmek istiyorum.'],
    fisilti: 'Bilge sakalını sıvazlıyor. Gözü bir taşın üstünde fazla kalıyor.', sinir: 'Güneş avlu duvarının ardına iniyor. Bilge elini tahtanın üstüne uzatıyor: savaş akşam biter.', donus: 'Raca parmağını taşın üstünde tutmuş, seni bekliyor.',
  },
};
export const DERSLER = [
  { fen: '4k3/8/8/8/8/4p3/8/2B1K3 w - - 0 1', hedef: 'c1e3', soz: ['Bilge: ', 'Bu fildir. Çapraz iki kare atlar, bir eksik bir fazla gitmez. Şu piyadeyi al.'], yanlis: ['Bilge: ', 'Fil dar yolda dönmez. Tam iki kare, çapraz.'] },
  { fen: '4k3/8/8/8/8/2p5/3Q4/4K3 w - - 0 1', hedef: 'd2c3', soz: ['Bilge: ', 'Bu vezirdir. Şahın yanından ayrılmaz, çapraz tek adım atar. Al.'], yanlis: ['Bilge: ', 'O kadar uzağa değil. Bir danışman koşmaz.'] },
  { fen: '4k3/4p3/8/3N4/8/8/8/4K3 w - - 0 1', hedef: 'd5e7', soz: ['Bilge: ', 'At, senin bildiğin gibi sıçrar. Onu kimse değiştiremedi.'], yanlis: ['Bilge: ', 'İki ileri, bir yana. Bir daha.'] },
];
const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#d98b45"/><circle cx="292" cy="50" r="19" fill="#f3cf7f"/><path d="M0 84q60-22 130-8t130-6 140 6V120H0Z" fill="#a4543a"/>
<g fill="#4b1b25"><path d="M0 0H400V12H0Z"/>${[0, 100, 200, 300].map(x => `<path d="M${x} 12H${x + 100}V60q-4-26-24-30-14-3-26-16-12 13-26 16-20 4-24 30Z"/><path d="M${x - 7} 12H${x + 7}V104H${x + 11}V120H${x - 11}V104H${x - 7}Z"/>`).join('')}<path d="M393 12H407V120H393Z"/></g>
<g fill="#6d2b2b"><path d="M150 110q-2-22 18-23 22-2 25 10 9 0 9 12h-4q0-6-4-7l-2 18h-6v-9h-19v9h-7v-10q-7 4-10 0Z"/><path d="M168 87l3-9h13l3 9Z"/></g>
<g fill="#2c0f17"><path d="M36 120V98q0-12 11-14a8 8 0 1 1 8 0q11 2 11 14v22ZM330 120v-20q0-12 11-14a8 8 0 1 1 8 0q11 2 11 14v20Z"/><path d="M335 78q2-12 10-13 9 1 10 13-10-5-20 0Z"/></g></svg>`;

async function ambar(o) {
  o.metniSil();
  await o.anlat(['Seni avludan çıkarıyorlar, ama kapıya değil, ambara doğru.', 'Kâtip buğday yığınının dibinde oturmuş, kumun üstüne kareler çizmiş.', ['Kâtip: ', 'Altmış dört kare. Sabahtan beri sayıyorum, yarısına gelmeden ülke bitti.'], ['Kâtip: ', 'Kafam dağılsın. İki araban var, benim bir atım. Atımı alırsan oyun senin. Atım seninkilerden birini kaparsa işin uzar.']]);
  const r = await o.mac({ ...MAC, ad: 'hint-ambar', fen: '8/8/2k3n1/8/8/8/1R6/R3K3 w - - 0 1', rakip: { pay: 20 }, sure: 500, aldi: null, metin: { ...MAC.metin, oneri: ['Kâtip: ', 'Atımla barışır mısın?'], erken: ['Kâtip: ', 'Daha yeni başladık.'], olmaz: ['Kâtip: ', 'Yok, atım iyi durumda.'], fisilti: 'Bir serçe yığından tane çalıyor, kumdaki taşlardan birinin yanına konuyor.', donus: 'Kâtip kaldığı sayıyı unutmuş, senin hamleni bekliyor.' } });
  if (r.sonuc === 'kazandi') { await o.anlat([['Kâtip: ', 'Yalnız kalan şah kaybeder. Bunu raca da bilmiyor, söyleme.'], 'Yığının içinden çatlak bir taş çıkarıyor. Raca öfkeyle atmış olmalı.']); return 'catlak'; }
  await o.anlat([['Kâtip: ', 'Kusura bakma, saymaya dönmem gerek.'], 'Taşın racada kaldı. Onu bir yerde yeniden göreceksin.']); return 'rakipte';
}

export async function oyna(o) {
  o.sahne(CIZIM);
  if (!o.suren('hint') && !o.suren('hint-ambar')) {
    await o.anlat(['Yüzüne sıcak vuruyor. Taş döşeli bir avludasın. Uzakta bir fil homurdanıyor.', 'Önündeki tahta dedeninkine benzemiyor. Bir kumaş parçası, üstünde tek renk kareler.', ['Bilge: ', 'Geç kaldın, konuk. Racaya savaşı kansız anlatacağız. Dört kolu var: piyade, at, fil, araba.']]);
    o.satir(['Bilge: ', 'Taşları tanıyor musun?']);
    if (await o.sec(['Tanıyorum, geçelim', 'Göster'])) for (const d of DERSLER) await o.ders({ ...d, kural: 'eski' });
    o.diz(MAC.fen, false, 'eski');
    await o.anlat([['Bilge: ', 'Unutma: vezir tek adım atar, fil iki kare atlar, piyade hep bir adım. Son kareye varan piyade vezir olur.'], ['Bilge: ', 'Şahı sıkıştıran kazanır. Rakibinin bütün ordusunu bitiren de kazanır.'],
      'Raca geliyor. On altısında var yok. Tahtaya bakıyor, sonra sana.', ['Raca: ', 'Bilge bunun karşılığında buğday istiyor. İlk kareye bir tane, sonrakine iki, sonrakine dört. Ne ucuz adam!'], ['Bilge: ', 'Konuk her taş aldığında kâtip dört kare saysın, efendim. Bakalım ucuz muymuş.']]);
  }
  const r = o.suren('hint-ambar') ? { sonuc: 'cabuk' } : await o.mac(MAC); let tas;
  if (r.sonuc === 'kazandi') { await o.anlat(['Raca şahına bakıyor. Gidecek yeri yok, yanında kimsesi de.', ['Raca: ', 'Ordum bitti ve kimse ölmedi. Bunu her gün oynayacağız.'], 'Kendi taşlarından birini avucuna koyuyor.']); tas = 'saglam'; }
  else if (r.sonuc === 'berabere') { await o.anlat([['Raca: ', 'Demek bazı savaşları kimse kazanmıyor.'], 'Taşı ikiye bölüyor. Yarısı sende kalıyor.']); tas = 'yarim'; }
  else if (r.sonuc === 'direndi') { await o.anlat([['Raca: ', 'Kazandım! Ama terledim.'], 'Bilge taşları geri diziyor.']); await o.kirilma(r, false, (a, b) => [[['Bilge: ', 'İşte burada.'], ['Bilge: ', `${a} oynadın.`]], [['Bilge: ', `${b} seni korurdu. Kaybeden taşı değil, anı hatırlasın.`]]]); await o.anlat(['Raca sana çatlak bir taş veriyor. Bilge de öğüdünü: sıkıştığında bir kez işine yarayacak.']); o.tavsiyeEkle(1); tas = 'catlak'; }
  else if (r.sonuc === 'cabuk') { await o.anlat([['Raca: ', 'Bu kadar mı? Konuğa buğdayı saydırın, belki onu becerir.']]); tas = await ambar(o); }
  else { await o.anlat(['Kumaşın ucunu bırakıp kalkıyorsun. Raca arkandan bakıyor, bilge bakmıyor.']); tas = 'yok'; }
  o.tasVer(1, tas);
  o.metniSil();
  await o.anlat([['Kâtip: ', `Altmış dördüncü kare, efendim. Yalnız o kareye ${bugday(64)} tane düşüyor.`], 'Avluda ses kesiliyor. Raca ilk kez bilgeye dikkatle bakıyor.', ['Bilge: ', 'Küçük görünen şeyi küçümsemeyin diye, efendim. Buğdayı istemiyorum.']]);
  if (await o.sec(['Geç', 'Gerçekte ne oldu?'])) {
    o.metniSil(); o.satir('Çaturanga, satrancın bilinen en eski atalarındandır. Adı “dört kol” demektir. Kuralları kesin bilinmiyor; burada sonraki şatranç kurallarıyla oynadın.');
    o.satir('Buğday hikâyesi bir efsane. Bilinen ilk yazılı hâli 1256’dan, İbn Hallikân’dan.'); o.satir('Hesap ise doğru. Raca, bilge ve kâtip kurgu.'); await o.sec(['Devam']);
  }
}
