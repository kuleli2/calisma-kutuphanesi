// 22. bölüm: Gemi (1927, kurgu). Hamleler: Alekhine - Bogoljubov, Bad Pistyan 1922.
export const bilgi = { no: 22, ad: 'Gemi', yer: 'New York ile Buenos Aires arası', yil: '1927', tema: 'gemi' };

const BAS = '2r3k1/5rp1/p2p3p/nq1P4/1pp1PB2/8/1P2Q1PP/2R2RK1 w - - 1 28';
const HAMLELER = 'f4h6 c4c3 e2g4 b5d7 g4d7 f7d7 b2c3 b4c3 h6d2 d7c7 d2f4 a5b3 f4d6 c7f7 f1f7 b3c1 f7f1 c1d3 d6a3 c3c2 d5d6 g8h7 h2h4 c8c4 e4e5 d3e5 a3b2 c4c8 f1c1 e5d7 g1f2 h7g6 f2e3 c8c6 b2d4 d7f6 e3d3 c6d6 c1c2'.split(' ');
const BURAYA = 21; // piyonun vezir çıkacağı an, bu kayıttaki sırası

// Adsız şampiyon: kuru, hatasızı sever; beklenmedikte duraksar.
const SAMPIYON = { degis: 1, gecer: .6, pay: 28, dalgin: .05 };
const TUCCAR = { degis: .5, gecer: 1, pay: 60, dalgin: .15 };
const KAMAROT = { pay: 15 };

export const MAC = {
  ad: 'gemi', fen: BAS, kural: 'yeni', ben: -1, hamleler: HAMLELER.slice(0, BURAYA + 1), rakip: SAMPIYON, usta: TUCCAR, sure: 900,
  araSoz: {
    1: [['Tüccar: ', 'Piyonu sürüyorum. Filini almak kolaydı, ama ben kolay adam değilim.']],
    4: [['Emekli kaptan: ', 'Vezirleri değişiyor. Kaybettiğini anlayan herkes bunu yapar.']],
    5: ['Vezirler tahtadan iniyor. Garson kül tablasını değiştiriyor, kimse bakmıyor.'],
    9: [['Tüccar: ', 'Şu piyonum yaşadıkça bu oyun benimdir.']],
    12: ['Şampiyon bir piyon daha alıyor ve pencereye dönüyor. Gemiler geçiyormuş gibi bakıyor, oysa dışarısı kapkara.'],
    15: [['Emekli kaptan: ', 'Kaleleri verdik, kaleleri aldık. Kim önde, bilen var mı?']],
    17: ['Atınız tahtanın ortasına iniyor. Masada ilk kez sandalyeler öne çekiliyor.'],
    19: ['Piyon c2’de. Önünde tek kare kaldı.'],
    20: ['Şampiyon d6’ya sürüyor. Elini çekerken acele etmiyor. Kimse o piyona bakmıyor.'],
  },
  kritik: { [BURAYA]: {
    niyet: 'c2c1q',
    once: [['Tüccar: ', 'Beyler, vezir çıkıyoruz.'], 'Eli piyona gidiyor. Salonda herkes gülümsüyor.'],
    sonra: ['a3c1', 'd3c1', 'd6d7'],
    sustu: ['Alkış kopuyor. Fil veziri alıyor, at fili alıyor. Sonra o unutulan piyon bir adım atıyor ve alkış kesiliyor.', ['Tüccar: ', 'Sen gördün, değil mi? Yüzünden belli. Otur o zaman. Kurtar.']],
  } },
  metin: {
    sor: [[ 'Tüccar: ', 'Neyini durduralım, delikanlı? Peki sen ne oynardın?'], ['Tüccar: ', 'Yine mi sen? Göster bakalım.'], ['Emekli kaptan: ', 'Bırakın konuşsun. Hangi taş?']],
    vazgec: [['Tüccar: ', 'Durdurup susuyor. Deniz tuttu herhâlde.']],
    ayni: [['Tüccar: ', 'Ben de onu oynuyordum zaten!']],
    red: [['Tüccar: ', 'Olmaz öyle şey. Ben bildiğimi oynarım.'], ['Emekli kaptan: ', 'O hamle batık gemi, evlat.']],
    kabul: [['Tüccar: ', 'Hım. Kötü değil. Peki, senin dediğin olsun.'], ['Emekli kaptan: ', 'Ben de onu düşünmüştüm, söylemedim.']],
    parlak: ['Gösterdiğin hamleye bakıyorlar. Biri saymaya başlıyor, yarıda bırakıyor. Kimse konuşmuyor.'],
    otur: ['Taş yerine oturunca şampiyon tahtaya dönüyor. Bu kez pencereye gitmiyor, sandalyesini çekiyor.', ['Şampiyon: ', 'Bunu hanginiz oynadı?'], 'Tüccar kendi sandalyesini sana itiyor. Buradan sonrası senin.'],
    bikti: [['Tüccar: ', 'Durun, oynamayın, durun! Bu kadar biliyorsan buyur, sen otur.'], 'Sandalye hâlâ sıcak.'],
    oneri: ['Şampiyon: ', 'Buradan ekmek çıkmaz. Berabere?'],
    erken: ['Şampiyon: ', 'Daha yeni oturdunuz.'],
    olmaz: ['Şampiyon: ', 'Hayır. Oynayalım.'],
    fisilti: 'Kamarot kahveni bırakırken gözü bir taşa takılıyor.',
    donus: 'Masa bıraktığın gibi. Kahve soğumuş.',
  },
};

const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#24170f"/><g stroke="#170e09" stroke-width="1.500"><path d="M0 34H400M0 86H400M50 0V120M150 0V120M250 0V120M350 0V120"/></g>
<defs><clipPath id="l1"><circle cx="100" cy="58" r="32"/></clipPath><clipPath id="l2"><circle cx="200" cy="58" r="32"/></clipPath><clipPath id="l3"><circle cx="300" cy="58" r="32"/></clipPath></defs>
${[100, 200, 300].map((x, i) => `<g clip-path="url(#l${i + 1})"><rect x="${x - 34}" y="22" width="68" height="72" fill="#16303b"/><g class="deniz"><path d="M${x - 80} 64q20 -7 40 0t40 0t40 0t40 0V130H${x - 80}Z" fill="#0a1a22"/><path d="M${x - 80} 74q20 -6 40 0t40 0t40 0t40 0" fill="none" stroke="#2c5260" stroke-width="1.500"/></g>${i === 1 ? '<circle cx="213" cy="42" r="6" fill="#d9d2b4"/>' : ''}</g><circle cx="${x}" cy="58" r="34" fill="none" stroke="#a37c38" stroke-width="6"/><circle cx="${x}" cy="58" r="37.500" fill="none" stroke="#5a421c" stroke-width="1.500"/>`).join('')}
<path d="M0 104H400V120H0Z" fill="#120b07"/><g fill="#0d0805"><path d="M26 120V92q0-13 11-15a9 9 0 1 1 9 0q11 2 11 15V120ZM346 120V88q0-13 11-15a9 9 0 1 1 9 0q12 2 12 15V120Z"/><path d="M344 63h27v-3h-6v-9h-15v9h-6Z"/></g></svg>`;

async function kirilmaGoster(o, r) {
  if (!r.kirilma) return;
  await o.izlet({ ...r.kirilma, hamleler: r.kirilma.once, ters: true, ara: 0, hizli: true });
  await o.anlat([['Şampiyon: ', 'Burası. Oyun burada kırıldı.'], ['Şampiyon: ', `Siz ${o.adlandir(r.kirilma.oynanan)} oynadınız.`]]);
  o.goster(r.kirilma.iyi); await o.anlat([['Şampiyon: ', `${o.adlandir(r.kirilma.iyi)} sizi ayakta tutardı. Bir daha böyle bir yere gelirseniz, önce bana ne istediğimi sorun.`]]); o.goster(null);
}

async function guverte(o) {
  await o.anlat(['Dışarı çıkıyorsun. Güverte ıslak, müzik içeride kalıyor.', 'Kamarot filikanın dibine çömelmiş. Dizinde avuç içi kadar bir cep tahtası var.', ['Kamarot: ', 'Bunu bir yolcu bıraktı bana. Üç gündür çözemiyorum. Beyaz kazanıyormuş, ama nasıl?']]);
  for (let i = 0; i < 2; i++) {
    const r = await o.mac({ ad: 'gemi-guverte', fen: '8/ppp3k1/8/PPP5/8/8/8/6K1 w - - 0 1', kural: 'yeni', ben: 1, hamleler: [], oturdu: true, rakip: KAMAROT, sure: 600, metin: { ...MAC.metin, oneri: ['Kamarot: ', 'Bitti galiba, berabere mi?'], erken: ['Kamarot: ', 'Ama kazanıyormuş, öyle demişti.'], olmaz: ['Kamarot: ', 'Bir daha bakalım.'], fisilti: 'Rüzgâr tahtayı eğiyor. Taşlardan biri yerinden oynar gibi oluyor.', donus: 'Kamarot tahtayı hâlâ dizinde tutuyor.' } });
    if (r.sonuc === 'kazandi') { await o.anlat([['Kamarot: ', 'Demek üçü birden yürümüyor. Biri ötekine yol açıyor.'], 'Cebinden çatlak bir taş çıkarıyor.', ['Kamarot: ', 'Salonda yere düşmüş. Sizin galiba.']]); return 'catlak'; }
    if (!i && r.sonuc !== 'terk') { o.satir(['Kamarot: ', 'Yok, böyle değil. Ben de hep burada takılıyorum. Bir daha dizeyim mi?']); if (await o.sec(['Başka sefere', 'Diz'])) continue; }
    break;
  }
  await o.anlat([['Kamarot: ', 'Olsun. Belki yarın bulurum.'], 'Taş şampiyonun cebinde kaldı. Onu bir yerde yeniden göreceksin.']); return 'rakipte';
}

export async function oyna(o) {
  o.sahne(CIZIM);
  if (!o.suren('gemi') && !o.suren('gemi-guverte')) {
    o.diz(BAS, true);
    await o.anlat([
      'Zemin sallanıyor. Önce başın döndü sandın, sonra lombozdan denizi gördün.',
      'Sigara salonunda altı kişi tek bir tahtanın başında. Hepsi siyahlarla oynuyor. Taşların altında çivi var, kareler delikli. Gemi yattıkça kimse taşını tutmuyor.',
      'Karşılarında tek kişi var: dünya şampiyonu. Hamlesini yapıyor, pencereye gidiyor, sırasını orada bekliyor.',
      ['Tüccar: ', 'Üç oyundur bizi eziyor. Ama bu sefer bak, delikanlı. İyi bak.'],
      ['Emekli kaptan: ', 'Bakabilir. Konuşursa üç kere konuşur, dördüncüde kapı şurada.'],
    ], 'Devam');
  }
  let r = o.suren('gemi-guverte') ? { sonuc: 'cabuk' } : await o.mac(MAC), tas;
  if (r.sonuc === 'kazandi') { await o.anlat(['Şampiyon uzun süre bakıyor. Sonra şahını yatırıyor, sessizce.', ['Şampiyon: ', 'Bir daha oynamayız.'], 'Kendi taşlarından birini avucuna bırakıyor. Sapasağlam.']); tas = 'saglam'; }
  else if (r.sonuc === 'berabere') { await o.anlat(['Şampiyon elini uzatıyor. İlk kez yüzüne bakıyor.', ['Şampiyon: ', 'Ne siz, ne ben.'], 'Masada bir taş ikiye ayrılmış duruyor. Yarısını alıyor, yarısını sana itiyor.']); tas = 'yarim'; }
  else if (r.sonuc === 'direndi') { await o.anlat([['Şampiyon: ', 'Beni iki kere düşündürdünüz. Alışık değilim.'], 'Herkes kalkarken o oturuyor. Taşları geriye doğru diziyor.']); await kirilmaGoster(o, r); await o.anlat(['Sana çatlak bir taş veriyor. Yanında da bir söz: sıkıştığında onu bir kez hatırlayacaksın.']); o.tavsiyeEkle(22); tas = 'catlak'; }
  else if (r.sonuc === 'cabuk') { await o.anlat(['Çabuk bitiyor. Şampiyon taşı cebine atıyor, tüccar sandalyesini geri istiyor.']); tas = await guverte(o); }
  else { await o.anlat(['Sandalyeyi itip çıkıyorsun. Arkandan biri gülüyor. Şampiyon gülmüyor, saatine bakıyor.']); tas = 'yok'; }
  o.tasVer(22, tas);

  o.metniSil();
  await o.anlat(['Salon boşalıyor. Kamarot sandalyeleri düzeltirken seninkinde duruyor.', ['Kamarot: ', 'O bey de burada otururdu.'], ['Kamarot: ', 'Bir akşam telgraf geldi. Okudu, güldü, kalktı. Dönmedi.'], 'Nasıl biriydi, diye soruyorsun.', ['Kamarot: ', 'Taşı bırakmadan önce iki parmağıyla bir an tutardı. Sizin gibi.'], 'Eline bakıyorsun. Bunu sana öğreten tek bir kişi var.']);

  if (await o.sec(['Geç', 'Gerçekte ne oldu?'])) {
    o.metniSil(); o.satir('Bu gemi ve yolcular kurgu. Hamleler gerçek: Alekhine ile Bogoljubov, 1922, Bad Pistyan.'); o.satir('Bogoljubov veziri çıkmadı, şahını h7’ye çekti. Oyun 47. hamlede berabere bitti.'); o.satir('Stefan Zweig de Satranç adlı eserinde bu konumu kullandı.');
    await o.izlet({ fen: BAS, kural: 'yeni', hamleler: HAMLELER, ters: true, basla: BURAYA, ara: 750 }); await o.sec(['Devam']);
  }
}
