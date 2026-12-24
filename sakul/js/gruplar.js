/* İş grubu + işin niteliği + sözleşme modeli -> taslak. Bina gruplarında taban TASLAK'tan gelir (taslak.js).
   KSTRY = Kamu Sağlık Tesisleri Ruhsatlandırma Yönetmeliği (md. 12-14 okundu, 2.4.2024 değişikliği dâhil).
   Kaynağı yazmayan satırlar mesleki kontrol listesidir, idareden teyit gerekir. Süreler tahmindir. */
'use strict';
/* takma adlar: ek satırlar hangi tabanda olursa olsun aynı adla bağlanır */
TASLAK.yeni.ad_ = { AVAN: 't2', MIMARI: 't3', STATIK: 't4', MEKANIK: 't5', ELEKTRIK: 't6', YANGIN: 't7', RUHSAT: 'i6', ISKAN: 'i12' };
TASLAK.esasli.ad_ = { AVAN: 't3', MIMARI: 't3', STATIK: 't4', MEKANIK: 't5', ELEKTRIK: 't6', YANGIN: 't7', RUHSAT: 'i4', ISKAN: 'i7' };
TASLAK.icmekan.ad_ = { AVAN: 't2', MIMARI: 't3', MEKANIK: 't4', ELEKTRIK: 't5', YANGIN: 't6' };
TASLAK.restorasyon.ad_ = { AVAN: 't3', MIMARI: 't3', STATIK: 't4', MEKANIK: 't5', ELEKTRIK: 't6', RUHSAT: 'i4', ISKAN: 'i6' };
TASLAK.fabrika.ad_ = { AVAN: 't3', MIMARI: 't3', STATIK: 't4', MEKANIK: 't5', ELEKTRIK: 't6', YANGIN: 't7', RUHSAT: 'i7', ISKAN: 'i10' };
TASLAK.altyapi.ad_ = { AVAN: 't3', MIMARI: 't5' };
TASLAK.ikmal = { ad: 'İkmal', yapim: 150, basla: 'i4 i5', ad_: { AVAN: 't3', MIMARI: 't3', STATIK: 't4', MEKANIK: 't5', ELEKTRIK: 't6', YANGIN: 't7', RUHSAT: 'i4', ISKAN: 'i7' },
  tasarim: [
    ['t1', 'Yapılmış işlerin tespiti ve rölöve', 'Mimari', 10, '', 'Önceki yüklenicinin yaptığı ve kalan işleri ayır.'],
    ['t2', 'Taşıyıcı sistem ve malzeme kontrolü', 'Statik', 15, 't1', 'Açıkta kalmış donatı ve betonu kontrol et.'],
    ['t3', 'Mimari proje revizyonu', 'Mimari', 12, 't1 i1', ''],
    ['t4', 'Statik rapor ve revizyon', 'Statik', 10, 't2', ''],
    ['t5', 'Mekanik proje revizyonu', 'Mekanik', 8, 't3', ''],
    ['t6', 'Elektrik proje revizyonu', 'Elektrik', 8, 't3', ''],
    ['t7', 'Yangın projesi revizyonu', 'Mekanik', 5, 't3', 'Yürürlükteki yönetmeliğe uygunluğunu kontrol et.']],
  izin: [
    ['i1', 'Önceki ruhsat ve onaylı projelerin temini', 'Belediye, işveren', 5, '', ''],
    ['i2', 'Durum tespit tutanağı', 'İşveren / idare', 5, 't1', 'Kalan işin kapsamını ve sorumluluğu belirler.'],
    ['i3', 'Yapı denetim veya fenni mesul değişikliği', 'Belediye', 5, 'i1', ''],
    ['i4', 'Ruhsat geçerliliği, yenileme ve yüklenici değişikliği', 'Belediye / ilgili idare', 15, 'i2 i3 t3 t4 t5 t6 t7', 'Ruhsat süresinin dolup dolmadığına bak.'],
    ['i5', 'İşyeri ve inşaat işi bildirimleri', 'SGK, Çalışma Bakanlığı', 3, 'i4', ''],
    ['i6', 'Enerji kimlik belgesi', 'Yetkili uzman', 3, 'YAPIM', 'PAİY md. 64.'],
    ['i7', 'Yapı kullanma izin belgesi', 'Belediye / ilgili idare', 22, 'YAPIM i6', 'Uygun bulunursa 30 gün içinde düzenlenir (PAİY md. 64).']] };
Object.assign(TASLAK, {
  havalimani: { yapim: 360, basla: 'i4 i5 i6 i7', ad_: { AVAN: 't2', MIMARI: 't3', STATIK: 't4', MEKANIK: 't5', ELEKTRIK: 't6', RUHSAT: 'i4' },
    tasarim: [['t1', 'Halihazır harita ve zemin araştırması', 'Altyapı', 20, '', ''], ['t2', 'Hava ve kara tarafı yerleşim planı', 'Altyapı', 20, 't1', ''], ['t3', 'Terminal mimari projesi', 'Mimari', 40, 't2', 'Terminal varsa.'], ['t4', 'Statik proje', 'Statik', 30, 't3:SS:15', ''], ['t5', 'Mekanik tesisat projesi', 'Mekanik', 25, 't3:SS:20', ''], ['t6', 'Elektrik tesisat projesi', 'Elektrik', 25, 't3:SS:20', ''], ['t7', 'Pist, taksiyolu ve apron kaplama projesi', 'Altyapı', 25, 't1 t2', ''], ['t8', 'Drenaj ve altyapı projesi', 'Altyapı', 20, 't7:SS:10', ''], ['t9', 'Saha aydınlatma ve seyrüsefer projesi', 'Elektrik', 20, 't7:SS:10', ''], ['t10', 'Bagaj ve güvenlik sistemleri projesi', 'Diğer', 20, 't3:SS:20', 'Terminal varsa.'], ['t11', 'Uçuş sürerken çalışma ve etaplama planı', 'Diğer', 10, 't2', 'Havalimanı açıkken çalışılacaksa.']],
    izin: [['i1', 'ÇED değerlendirmesi', 'Çevre, Şehircilik ve İklim Değişikliği Bakanlığı', 60, 't2', 'Kapsamını ÇED listelerinden kontrol et.'], ['i2', 'Mania ve havacılık emniyeti görüşü', 'SHGM', 20, 't2', 'Vinçleri de bildir.'], ['i3', 'Havalimanı işletmecisi proje onayı', 'DHMİ / işletmeci', 20, 't3 t4 t5 t6 t7 t8 t9 t10', ''], ['i4', 'Yapı ruhsatı veya istisna yazısı', 'İlgili idare', 22, 'i1 i2 i3', 'Kamu ulaşım tesislerinin ayrı hükmü var, PAİY md. 56’ya bak.'], ['i5', 'Çalışma sahası ve uçuş bildirimi koordinasyonu', 'DHMİ', 10, 't11', 'NOTAM gerekebilir.'], ['i6', 'Giriş kartları ve araç izinleri', 'Havalimanı mülki idaresi', 10, 'i3', ''], ['i7', 'İşyeri ve inşaat işi bildirimleri', 'SGK, Çalışma Bakanlığı', 3, 'i4', ''], ['i8', 'Seyrüsefer ve aydınlatma uçuş kontrolü', 'DHMİ', 10, 'YAPIM', ''], ['i9', 'Havalimanı sertifikası güncellemesi', 'SHGM', 20, 'i8', '']] },
  hes: { yapim: 480, basla: 'i4 i5 i6 i7 i8 i9 i10', ad_: { AVAN: 't4', MIMARI: 't7', STATIK: 't7', ELEKTRIK: 't9', RUHSAT: 'i7' },
    tasarim: [['t1', 'Harita ve arazi ölçümü', 'Altyapı', 25, '', ''], ['t2', 'Jeoloji, sondaj ve malzeme araştırması', 'Statik', 45, 't1:SS:10', ''], ['t3', 'Hidroloji ve fizibilite', 'Altyapı', 40, 't1:SS:10', ''], ['t4', 'Baraj veya regülatör projesi', 'Altyapı', 60, 't2 t3', ''], ['t5', 'İletim tüneli veya kanalı projesi', 'Altyapı', 45, 't2 t3', ''], ['t6', 'Yükleme havuzu ve cebri boru projesi', 'Altyapı', 40, 't5:SS:20', ''], ['t7', 'Santral binası projesi', 'Statik', 40, 't4:SS:20', ''], ['t8', 'Türbin, jeneratör ve elektromekanik tasarım', 'Mekanik', 60, 't3', 'Teslim süresi uzundur, erken sipariş ver.'], ['t9', 'Şalt sahası ve enerji nakil hattı projesi', 'Elektrik', 30, 't7:SS:10', '']],
    izin: [['i1', 'Önlisans ve üretim lisansı', 'EPDK', 120, 't3', ''], ['i2', 'Su kullanım hakkı anlaşması', 'DSİ', 60, 't3', ''], ['i3', 'ÇED değerlendirmesi', 'Çevre, Şehircilik ve İklim Değişikliği Bakanlığı', 90, 't3', ''], ['i4', 'Orman izni', 'Orman idaresi', 60, 'i3', 'Ormanlık alandaysa.'], ['i5', 'Kamulaştırma', 'EPDK / ilgili idare', 120, 'i1:SS:60', ''], ['i6', 'Su yapıları proje onayı', 'DSİ / yetkili kuruluş', 45, 't4 t5 t6 t7', ''], ['i7', 'İmar planı ve yapı ruhsatı işlemleri', 'İlgili idare', 45, 'i3 t7', 'Kamu dışı santralde istisnaları ayrıca kontrol et.'], ['i8', 'Şebeke bağlantı anlaşması', 'TEİAŞ / dağıtım şirketi', 30, 'i1', ''], ['i9', 'Patlayıcı madde izinleri', 'Valilik', 20, 't5', 'Patlatma yapılacaksa.'], ['i10', 'İşyeri ve inşaat işi bildirimleri', 'SGK, Çalışma Bakanlığı', 3, 'i7', ''], ['i11', 'Su tutma izni', 'DSİ', 20, 'YAPIM', ''], ['i12', 'Elektromekanik testler ve santral kabulü', 'Enerji Bakanlığı / yetkili kuruluş', 20, 'i11 t9', '']] },
  aritma: { yapim: 240, basla: 'i5 i6 i7', ad_: { AVAN: 't2', MIMARI: 't5', STATIK: 't5', MEKANIK: 't6', ELEKTRIK: 't7', RUHSAT: 'i5' },
    tasarim: [['t1', 'Debi ve su karakterizasyonu', 'Diğer', 20, '', 'Numune ve pilot deneme süresini ekle.'], ['t2', 'Proses tasarımı', 'Diğer', 25, 't1', ''], ['t3', 'Hidrolik profil ve yerleşim', 'Altyapı', 12, 't2', ''], ['t4', 'Zemin araştırması', 'Statik', 15, 'i1', ''], ['t5', 'İnşaat ve statik proje', 'Statik', 25, 't3 t4', 'Su yalıtımı ve yüzme (kaldırma) kontrolü.'], ['t6', 'Mekanik ekipman ve boru projesi', 'Mekanik', 25, 't3', ''], ['t7', 'Elektrik ve otomasyon projesi', 'Elektrik', 20, 't6:SS:12', ''], ['t8', 'Geri kazanım, deşarj ve çamur hattı projesi', 'Altyapı', 15, 't3', '']],
    izin: [['i1', 'Yer tahsisi ve imar durumu', 'OSB yönetimi / belediye', 10, '', ''], ['i2', 'ÇED değerlendirmesi', 'Çevre, Şehircilik ve İklim Değişikliği İl Müdürlüğü', 45, 't2', 'Kapsamını ÇED listelerinden kontrol et.'], ['i3', 'Arıtma tesisi proje onayı', 'Çevre, Şehircilik ve İklim Değişikliği İl Müdürlüğü', 30, 't2 t3 t6', 'Hangi tesislerde arandığını İl Müdürlüğünden sor.'], ['i4', 'Elektrik bağlantı görüşü', 'OSB / dağıtım şirketi', 15, 't2', ''], ['i5', 'Yapı ruhsatı', 'OSB yönetimi / belediye', 22, 't5 t6 t7 t8 i2 i3 i4', ''], ['i6', 'İşyeri ve inşaat işi bildirimleri', 'SGK, Çalışma Bakanlığı', 3, 'i5', ''], ['i7', 'Mevcut tesiste çalışma ve bağlantı izni', 'Tesis işletmecisi', 5, 't8', 'Çalışan tesise bağlanılıyorsa.'], ['i8', 'Devreye alma ve performans testi', 'Yüklenici, işletmeci', 45, 'YAPIM', 'Biyolojik proseslerde uzar.'], ['i9', 'Çevre izni ve deşarj izni', 'Çevre, Şehircilik ve İklim Değişikliği İl Müdürlüğü', 45, 'i8', ''], ['i10', 'Yapı kullanma izin belgesi', 'OSB yönetimi / belediye', 22, 'YAPIM', '']] },
  elektrik: { yapim: 60, basla: 'i1 i2 i3 i4 i5', ad_: { AVAN: 't1', MIMARI: 't2', ELEKTRIK: 't2' },
    tasarim: [['t1', 'Güzergâh etüdü ve ölçüm', 'Altyapı', 10, '', ''], ['t2', 'Hat ve kablo projesi', 'Elektrik', 15, 't1', ''], ['t3', 'Direk ve temel hesapları', 'Statik', 10, 't2:SS:5', ''], ['t4', 'Trafo, koruma ve topraklama projesi', 'Elektrik', 10, 't2:SS:5', '']],
    izin: [['i1', 'Elektrik proje onayı', 'Dağıtım şirketi / yetkili kurum', 15, 't2 t3 t4', ''], ['i2', 'Kamulaştırma veya irtifak', 'Yatırımcı idare', 60, 't1', 'Özel mülkiyetten geçiyorsa.'], ['i3', 'Orman, yol ve dere geçiş izinleri', 'İlgili kurumlar', 30, 't1', 'Geçiş varsa.'], ['i4', 'Kazı ruhsatı', 'Belediye / AYKOME', 10, 't2', 'Yer altı hattı varsa.'], ['i5', 'Enerji kesintisi planı', 'Dağıtım şirketi', 5, 't4', ''], ['i6', 'Tesis kabulü ve enerjilendirme', 'Dağıtım şirketi / yetkili kurum', 10, 'YAPIM', '']] },
  tesisat: { yapim: 60, basla: 'i1 i2 i3 i4', ad_: { AVAN: 't2', MIMARI: 't2', STATIK: 't4', MEKANIK: 't3', ELEKTRIK: 't5' },
    tasarim: [['t1', 'Mevcut tesisat tespiti', 'Mekanik', 5, '', ''], ['t2', 'Akış şeması ve kapasite hesabı', 'Mekanik', 8, 't1', ''], ['t3', 'Boru, ekipman ve gerilme projesi', 'Mekanik', 15, 't2', ''], ['t4', 'Çelik destek ve kaide projesi', 'Statik', 8, 't3:SS:5', ''], ['t5', 'Elektrik ve enstrüman projesi', 'Elektrik', 8, 't3:SS:5', '']],
    izin: [['i1', 'Tesis duruş ve bağlantı planı onayı', 'Tesis işletmecisi', 10, 't3', ''], ['i2', 'Basınçlı ekipman belgeleri', 'Üretici / onaylanmış kuruluş', 10, 't3', ''], ['i3', 'Kaynakçı ve kaynak yöntemi onayları', 'İşveren / muayene kuruluşu', 5, 't3', ''], ['i4', 'İş izni sistemi ve sıcak çalışma izni', 'Tesis işletmecisi', 3, 't2', ''], ['i5', 'Basınç ve sızdırmazlık testleri', 'Muayene kuruluşu', 5, 'YAPIM', ''], ['i6', 'Periyodik kontrol ve devreye alma', 'Yetkili muayene kuruluşu', 5, 'i5', '']] }
});

/* [nitelik (Y yeni/ilave, E esaslı/ikmal/restorasyon, B basit), 'tasarim'|'izin', anahtar, ad, disiplin|kurum, gün, öncül, not, bunu bekleyenler] */
const GRUP = {
  saglik: { ad: 'Sağlık (hastane)', yapim: 600, bina: true, ek: [
    ['YE', 'tasarim', 'h1', 'Tıbbi ihtiyaç programı ve planlama', 'Medikal', 15, '', 'Yatak sayısı, ameliyathane, yoğun bakım ve görüntüleme kapasitesi.', 'AVAN'],
    ['YEB', 'tasarim', 'h2', 'Tıbbi cihaz yerleşimi ve oda veri föyleri', 'Medikal', 20, 'MIMARI:SS:5', 'Cihaz ağırlığı, elektrik, su ve soğutma ihtiyacını tesisat projelerine ver.', 'RUHSAT'],
    ['YEB', 'tasarim', 'h3', 'Medikal gaz projesi', 'Mekanik', 12, 'MIMARI:SS:10', '', 'RUHSAT'],
    ['YEB', 'tasarim', 'h4', 'Ameliyathane ve yoğun bakım havalandırma projesi', 'Mekanik', 15, 'MIMARI:SS:10', 'Temiz oda sınıfları ve basınç farkları.', 'RUHSAT'],
    ['YEB', 'tasarim', 'h5', 'Radyasyon alanları ve zırhlama projesi', 'Medikal', 12, 'h2', 'Alan tasarımı NDK mevzuatına göre yapılır.', 'RUHSAT'],
    ['Y', 'tasarim', 'h6', 'Sismik izolatör tasarımı ve testleri', 'Statik', 30, 'STATIK:SS:5', 'Zorunlu olup olmadığını güncel Bakanlık kuralından ve sözleşmeden kontrol et. Üretim ve test süresi uzundur.', 'RUHSAT'],
    ['YE', 'tasarim', 'h7', 'Jeneratör, kesintisiz güç ve trafo projesi', 'Elektrik', 10, 'ELEKTRIK:SS:5', '', 'RUHSAT'],
    ['YEB', 'tasarim', 'h8', 'Hemşire çağrı, bilgi sistemi ve zayıf akım projesi', 'Elektrik', 12, 'MIMARI:SS:10', '', ''],
    ['EB', 'tasarim', 'h9', 'Enfeksiyon kontrolü ve etaplama planı', 'Medikal', 8, 'AVAN', 'Hastane çalışırken iş yapılacaksa. Toz, gürültü, hasta yolu ve kesintileri planla.', 'BASLA'],
    ['Y', 'izin', 'j1', 'Sağlık Bakanlığı ön izni (avan proje)', 'Sağlık Bakanlığı', 30, 'AVAN', 'Kamu tesisinde uygunluk notlu avan proje mühendislik projelerine esas olur, 2 yıl geçerlidir (KSTRY md. 13). Bakanlık yatırım programındaki tesiste başvuru aranmaz (md. 12). Özel hastanenin yönetmeliği ayrıdır.', 'MIMARI'],
    ['E', 'izin', 'j2', 'Proje değişikliği için Sağlık Bakanlığı ön izni', 'Sağlık Bakanlığı', 30, 'MIMARI', 'Proje değişikliğinde ruhsat başvurusundan önce alınır (KSTRY md. 13).', 'RUHSAT'],
    ['B', 'izin', 'j3', 'İl Sağlık Müdürlüğü tadilat izni', 'İl Sağlık Müdürlüğü', 10, 'MIMARI', 'Taşıyıcıyı etkilemeyen tadilatta müdürlük izni, ruhsat idaresinin uygun görmesi ve ruhsat projesine işlenmesi gerekir (KSTRY md. 13).', 'BASLA'],
    ['YE', 'izin', 'j4', 'NDK radyasyon lisansı', 'Nükleer Düzenleme Kurumu', 30, 'YAPIM h5', 'Radyasyon kaynakları için lisans zorunlu (Radyoloji Hizmetleri Yönetmeliği md. 5).', ''],
    ['YEB', 'izin', 'j5', 'Medikal gaz ve temiz oda testleri', 'Yetkili test kuruluşu', 10, 'YAPIM', '', ''],
    ['YE', 'izin', 'j6', 'Tıbbi cihaz kurulumu ve kabulleri', 'Cihaz firmaları, idare', 20, 'YAPIM', '', ''],
    ['Y', 'izin', 'j7', 'Helikopter pisti izni', 'SHGM', 20, 'AVAN', 'Helikopter pisti varsa.', ''],
    ['YE', 'izin', 'j8', 'Hastane ruhsatı ve faaliyet izin belgesi', 'Sağlık Bakanlığı / İl Sağlık Müdürlüğü', 20, 'ISKAN j4 j5 j6', 'Komisyon onaylı mimari proje üzerinden yerinde inceler (KSTRY md. 14).', '']] },
  konut: { ad: 'Konut, rezidans ve lojman', yapim: 420, bina: true, ek: [
    ['Y', 'tasarim', 'h1', 'Bağımsız bölüm listesi ve paylaşım tablosu', 'Mimari', 5, 'MIMARI', 'Mimari projenin parçasıdır (PAİY md. 57).', 'RUHSAT'],
    ['Y', 'tasarim', 'h2', 'Örnek daire ve satış ofisi projesi', 'Mimari', 15, 'MIMARI', 'Satış varsa.', ''],
    ['YEB', 'tasarim', 'h3', 'Islak hacim, mutfak ve kapı detayları', 'Mimari', 15, 'MIMARI', '', ''],
    ['Y', 'izin', 'j1', 'Kat irtifakı kurulması', 'Tapu müdürlüğü', 7, 'RUHSAT h1', 'Bağımsız bölüm satılacaksa.', ''],
    ['Y', 'izin', 'j2', 'Ön ödemeli satış hazırlığı', 'Hukuk, banka / sigorta', 10, 'RUHSAT', 'Proje aşamasında satış varsa. Ruhsat ve teminat şartını güncel tüketici mevzuatından kontrol et.', ''],
    ['Y', 'izin', 'j3', 'Kat mülkiyetine geçiş', 'Tapu müdürlüğü', 10, 'ISKAN', '', ''],
    ['Y', 'izin', 'j4', 'Site yönetimi kuruluşu ve daire teslimleri', 'Yönetim', 20, 'ISKAN', '', '']] },
  idari: { ad: 'İdari, ticari, askerî ve dinî bina', yapim: 240, bina: true, ek: [
    ['EB', 'tasarim', 'h1', 'Çatı ve cephe detay projesi', 'Mimari', 7, 't1', 'Çatı onarımı, yalıtım veya cephe işi varsa. Çelik çatıda ek yükü statikçiye kontrol ettir.', 'BASLA'],
    ['YE', 'tasarim', 'h2', 'Güvenlik ve geçiş kontrol projesi', 'Elektrik', 8, 'MIMARI:SS:8', '', ''],
    ['YE', 'izin', 'j1', 'Kullanıcı kurum proje onayı', 'Kullanıcı kurum / askerî makam', 15, 'MIMARI', 'Kurum veya askerî bina ise.', 'RUHSAT'],
    ['Y', 'izin', 'j2', 'İşyeri açma ve çalışma ruhsatları', 'Belediye', 15, 'ISKAN', 'Ticari alan varsa.', ''],
    ['EB', 'izin', 'j3', 'Yüksekte çalışma ve çevre güvenliği planı', 'İşveren, İSG uzmanı', 3, 't1', 'Çatı veya cephe işi varsa.', 'BASLA']] },
  fabrika: { ad: 'Fabrika ve depo', yapim: 260, taban: 'fabrika', bina: true, ek: [
    ['Y', 'tasarim', 'h1', 'Raf yerleşimi ve zemin betonu projesi', 'Statik', 12, 'MIMARI:SS:10', 'Depo ise. Raf ve forklift yükü zemin betonunu belirler.', 'RUHSAT'],
    ['Y', 'tasarim', 'h2', 'Tır manevra ve yükleme rampası projesi', 'Altyapı', 8, 'MIMARI:SS:10', 'Depo ise.', '']] },
  aritma: { ad: 'Su ve atık su arıtma', taban: 'aritma' },
  egitim: { ad: 'Eğitim ve yurt', yapim: 300, bina: true, ek: [
    ['Y', 'tasarim', 'h1', 'Derslik, oda ve ihtiyaç programı', 'Mimari', 10, '', '', 'AVAN'],
    ['Y', 'tasarim', 'h2', 'Hacim akustiği projesi', 'Mimari', 8, 'MIMARI:SS:10', 'Derslik, salon ve oditoryum için.', ''],
    ['Y', 'tasarim', 'h3', 'Mutfak ve yemekhane projesi', 'Mekanik', 8, 'MIMARI:SS:10', 'Varsa.', ''],
    ['YE', 'izin', 'j1', 'İlgili kurum proje onayı', 'MEB, üniversite veya yurt idaresi', 15, 'MIMARI', '', 'RUHSAT'],
    ['Y', 'izin', 'j2', 'Kurum açma veya kullanım izni', 'MEB, üniversite veya yurt idaresi', 15, 'ISKAN', '', '']] },
  otel: { ad: 'Otel ve turizm', yapim: 420, bina: true, ek: [
    ['Y', 'tasarim', 'h1', 'İşletmeci marka standartları ve oda programı', 'Mimari', 10, '', 'Zincir otelse.', 'AVAN'],
    ['YEB', 'tasarim', 'h2', 'İç mimari proje', 'Mimari', 25, 'MIMARI', '', ''],
    ['YEB', 'tasarim', 'h3', 'Örnek oda uygulaması ve onayı', 'Mimari', 20, 'h2', '', ''],
    ['YE', 'tasarim', 'h4', 'Mutfak ve çamaşırhane projesi', 'Mekanik', 10, 'MIMARI:SS:10', '', 'RUHSAT'],
    ['YE', 'tasarim', 'h5', 'Havuz ve spa projesi', 'Mekanik', 10, 'MIMARI:SS:10', 'Varsa.', ''],
    ['Y', 'izin', 'j1', 'Turizm yatırımı belgesi', 'Kültür ve Turizm Bakanlığı', 20, 'AVAN', 'Gerekliliğini güncel mevzuattan kontrol et.', ''],
    ['Y', 'izin', 'j2', 'Turizm işletmesi belgesi', 'Kültür ve Turizm Bakanlığı', 20, 'ISKAN', '', ''],
    ['Y', 'izin', 'j3', 'İşyeri açma ve çalışma ruhsatı', 'Belediye', 15, 'ISKAN', '', ''],
    ['YEB', 'izin', 'j4', 'Marka açılış denetimi', 'Otel işletmecisi', 10, 'YAPIM', 'Zincir otelse.', '']] },
  hes: { ad: 'Hidroelektrik santral', taban: 'hes' },
  havalimani: { ad: 'Havalimanı', taban: 'havalimani' },
  altyapi: { ad: 'Altyapı ve şebeke', taban: 'altyapi', eski: true },
  tesisat: { ad: 'Endüstriyel tesisat ve ısı merkezi', taban: 'tesisat', eski: true },
  elektrik: { ad: 'Elektrik ve enerji nakil hattı', taban: 'elektrik', eski: true }
};
const NITELIK = { yeni: 'Yeni yapım', ilave: 'İlave / genişletme', basit: 'Basit tadilat, onarım (ruhsatsız)', esasli: 'Esaslı tadilat, güçlendirme', ikmal: 'İkmal (yarım kalan iş)', restorasyon: 'Restorasyon (tescilli yapı)' };
const MODEL = {
  ozel: { ad: 'Özel sektör işvereni', izin: [['m1', 'İşveren proje onayı', 'İşveren', 5, 'MIMARI', '', 'BASLA'], ['m2', 'Yer teslimi', 'İşveren', 2, '', '', 'BASLA'], ['m3', 'Geçici kabul', 'İşveren', 10, 'YAPIM', 'Süre ve şartları sözleşmeden al.', '']] },
  kamu: { ad: 'Kamu ihalesi', izin: [['m1', 'Yer teslimi', 'İdare', 5, '', '', 'BASLA'], ['m2', 'İş programının idareye onaylatılması', 'İdare', 10, 'm1', 'Süreyi sözleşmeden al.', ''], ['m3', 'İdare proje onayı', 'İdare', 15, 'MIMARI', 'Projeyi yüklenici hazırlıyorsa.', 'RUHSAT'], ['m4', 'Geçici kabul', 'İdare kabul komisyonu', 15, 'YAPIM', 'Kesin kabul ve teminat süresini sözleşmeden al.', '']] },
  ppp: { ad: 'Kamu-özel iş birliği / YİD', izin: [['m1', 'Finansal kapanış', 'Kreditörler, idare', 60, '', '', 'BASLA'], ['m2', 'Yer teslimi', 'İdare', 5, 'm1', '', 'BASLA'], ['m3', 'İdare proje onayı', 'İdare', 20, 'MIMARI', '', 'RUHSAT'], ['m4', 'İşletmeye hazırlık ve personel eğitimi', 'Görevli şirket', 30, 'YAPIM', '', ''], ['m5', 'Tesis kabulü ve işletmeye geçiş', 'İdare', 15, 'm4 ISKAN', '', '']] },
  epc: { ad: 'Anahtar teslim (EPC)', izin: [['m1', 'İşveren tasarım onayı', 'İşveren', 10, 'MIMARI', '', 'RUHSAT'], ['m2', 'Devreye alma ve garanti performans testleri', 'Yüklenici, işveren', 20, 'YAPIM', '', ''], ['m3', 'Geçici kabul', 'İşveren', 10, 'm2', '', '']] },
  kendi: { ad: 'Kendi yatırımımız', izin: [['m1', 'Arsa, tapu ve finansman hazırlığı', 'Yatırımcı', 15, '', '', 'BASLA'], ['m2', 'Bütçe ve yatırım onayı', 'Yönetim', 5, 'AVAN', '', 'BASLA']] }
};
const NBASE = { yeni: 'yeni', ilave: 'yeni', basit: 'icmekan', esasli: 'esasli', ikmal: 'ikmal', restorasyon: 'restorasyon' };
const sahip = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function taslakUret(grup, nitelik, model) {
  const G = GRUP[grup], yeni = nitelik === 'yeni' || nitelik === 'ilave';
  const T = JSON.parse(JSON.stringify(TASLAK[G.taban && (yeni || !G.bina) ? G.taban : NBASE[nitelik]])), A = T.ad_ || {};
  if (yeni && G.yapim) T.yapim = G.yapim;
  const bul = k => T.tasarim.find(x => x[0] === k) || T.izin.find(x => x[0] === k);
  const cevir = s => s.split(' ').filter(Boolean).map(o => { const [k, ...r] = o.split(':'); if (/^(t|i|h|j|m)\d+$/.test(k) || k === 'YAPIM') return bul(k) || k === 'YAPIM' ? o : ''; const h = A[k] || (k === 'ISKAN' ? 'YAPIM' : ''); return h ? [h, ...r].join(':') : ''; }).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' ');
  const ekle = (b, [k, ad, kim, gun, onc, not, hedef]) => {
    if (T[b].some(x => x[1] === ad)) return;
    T[b].push([k, ad, kim, gun, cevir(onc), not]);
    for (const h of (hedef || '').split(' ').filter(Boolean)) { const r = A[h] && bul(A[h]); if (r) r[4] = (r[4] + ' ' + k).trim(); else T.basla += ' ' + k; }
  };
  if (nitelik !== 'yeni' && (!G.bina || nitelik === 'ilave')) ekle('tasarim', ['t0', 'Mevcut yapının ve tesisin tespiti', 'Statik', 12, '', 'Yeni işin mevcut taşıyıcı sisteme ve tesisata etkisini belirle.', 'AVAN']);
  const n = yeni ? 'Y' : nitelik === 'basit' ? 'B' : 'E';
  for (const e of G.ek || []) if (e[0].includes(n)) ekle(e[1], e.slice(2));
  for (const m of MODEL[model].izin) ekle('izin', m);
  T.ad = [G.ad, NITELIK[nitelik], MODEL[model].ad].join(' · ');
  return T;
}
