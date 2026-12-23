// Metrodan Kaçış — MiniGame kontratına sarılmış oyun.
// İlk sürüm metrodan-kacis/src/main.ts idi. Sonradan eklenenler: tek zıplama + eğilme (aşağı kaydır),
// tavandan sarkan engeller, karşıdan gelen yayalar, karşıdan gelen metro treni (çatısına çıkılır),
// istasyonlarda reklam afişleri ve yolcular, çizgi film tarzı koşucu ve Paris.
import { view, makeLayer } from "../../core/scale.js";
import * as H from "../../core/hud.js";
import { KEYS, getNum, setNum, getStr, setStr } from "../../core/storage.js";
import { sfx, music } from "../../core/audio.js";
import { haptic } from "../../core/haptics.js";
// Oyunun dünyası 360 birim yüksekliğinde; kabuğun BASE_H=540 ekranına 1.5 kat büyütülür.
// Böylece yatay ekranda ölçek eskisiyle birebir aynı kalır (dpr * ekranYüksekliği / 360).
const K = 540 / 360;
let ctx;
let host = null;
let bgLayer = null;
let dpr = 1, scale = 1, viewW = 520, viewH = 360, groundY = 300, runnerX = 200;
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
let state = "PLAYING";
const rrect = (x, y, w, h, r) => H.rrect(ctx, x, y, w, h, r);
const fitText = (t, maxW, size, weight = "800") => H.fitText(ctx, t, maxW, size, weight);
const font = (size, weight = "700") => H.font(ctx, size, weight);
function getBest() { return Math.max(0, getNum(KEYS.cerezBest, 0)); }
function layout() {
    dpr = view.dpr;
    scale = view.scale * K;
    viewW = view.worldW / K;
    viewH = view.worldH / K;
    groundY = Math.min(viewH - 60, viewH * 0.5 + 170);
    runnerX = Math.max(190, Math.min(viewW * 0.42, 360));
    safe.top = view.safe.top / K;
    safe.right = view.safe.right / K;
    safe.bottom = view.safe.bottom / K;
    safe.left = view.safe.left / K;
    // Statik arka planı offscreen'a bir kez çiz
    const layer = makeLayer();
    const main = ctx;
    ctx = layer.ctx;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    paintStaticBackground();
    ctx = main;
    bgLayer = layer.canvas;
}
function endGame() {
    state = "GAMEOVER";
    const lv = g.level;
    const win = g.win >= 0;
    const title = win ? "Afiyet olsun! Büyük kaçış tamam!"
        : g.crash ? LV[lv].crash
            : lv === LAST_LEVEL ? "Hepsi birden seni yakaladı!" : CHASER[lv] + " seni yakaladı!";
    const detail = win ? "Lütfi herkesi sofraya davet etti. Final bonusu +" + TUNE.finalBonus
        : lv === 2 ? "Son geçilen yer: " + g.lastStation + " · " + fmtM(altM()) + " m"
            : lv >= 3 ? "Son geçilen yer: " + g.lastStation
                : "Son geçilen durak: " + g.lastStation;
    music.stop();
    if (!win && g.score <= getBest())
        sfx.sad();
    // Önceki bölümden gelip bu bölümde kaybedene "N. bölümden başla" kısayolu
    const next = lv >= 2 && g.fromLevel1 && !win ? { label: lv + ". Bölümden Başla", params: { bolum: lv } } : undefined;
    if (host)
        host.gameOver({ score: g.score, title, detail, next });
}
const DURAKLAR = [
    { ad: "Koru", hat: "M2" },
    { ad: "Çayyolu", hat: "M2" },
    { ad: "Ümitköy", hat: "M2" },
    { ad: "Beytepe", hat: "M2" },
    { ad: "Tarım Bakanlığı-Danıştay", hat: "M2" },
    { ad: "Bilkent", hat: "M2" },
    { ad: "ODTÜ", hat: "M2" },
    { ad: "MTA", hat: "M2" },
    { ad: "Söğütözü", hat: "M2" },
    { ad: "Millî Kütüphane", hat: "M2" },
    { ad: "Necatibey", hat: "M2" },
    { ad: "Kızılay", hat: "M1 · M2" },
    { ad: "Sıhhiye", hat: "M1" },
    { ad: "Ulus", hat: "M1" },
    { ad: "Kültür Merkezi", hat: "M1" },
    { ad: "Akköprü", hat: "M1" },
    { ad: "İvedik", hat: "M1" },
    { ad: "Yenimahalle", hat: "M1" },
    { ad: "Demetevler", hat: "M1" },
    { ad: "Hastane", hat: "M1" },
    { ad: "Macunköy", hat: "M1" },
    { ad: "Ostim", hat: "M1" },
    { ad: "Batıkent", hat: "M1 · M3" },
    { ad: "Batı Merkez", hat: "M3" },
    { ad: "Mesa", hat: "M3" },
    { ad: "Botanik", hat: "M3" },
    { ad: "İstanbul Yolu", hat: "M3" },
    { ad: "Eryaman 1-2", hat: "M3" },
    { ad: "Eryaman 5", hat: "M3" },
    { ad: "Devlet Mahallesi", hat: "M3" },
    { ad: "Harikalar Diyarı", hat: "M3" },
    { ad: "Fatih", hat: "M3" },
    { ad: "GOP", hat: "M3" },
    { ad: "OSB-Törekent", hat: "M3" },
];
// 1. bölüm Kızılay'da biter: perondaki metroya atlayıp Paris'ten kurtulursun.
const END1 = 11;
// 2. bölüm: Erciyes Dağı (Kayseri). Kapılar ve kamplar; en sonda zirve.
const ERCIYES = [
    { ad: "Tekir Kapı", hat: "2.150 m", m: 2150 },
    { ad: "Hisarcık Kapı", hat: "2.350 m", m: 2350 },
    { ad: "Hacılar Kapı", hat: "2.550 m", m: 2550 },
    { ad: "Develi Kapı", hat: "2.750 m", m: 2750 },
    { ad: "Tekir Yaylası", hat: "2.950 m", m: 2950 },
    { ad: "Kartal Yuvası", hat: "3.200 m", m: 3200 },
    { ad: "Buzul Vadisi", hat: "3.450 m", m: 3450 },
    { ad: "Zirve Kampı", hat: "3.700 m", m: 3700 },
];
const SUMMIT_M = 3917;
// 3. bölüm: Karadeniz. Çay bahçelerinden yaylalara, oradan denize.
const KARADENIZ = [
    { ad: "Rize Çay Bahçeleri", hat: "Rize" },
    { ad: "Ziraat Çay Bahçesi", hat: "Rize" },
    { ad: "Çamlıhemşin", hat: "Rize" },
    { ad: "Zil Kale", hat: "Rize" },
    { ad: "Ayder Yaylası", hat: "Rize" },
    { ad: "Uzungöl", hat: "Trabzon" },
    { ad: "Zigana", hat: "Trabzon" },
    { ad: "Sürmene", hat: "Trabzon" },
];
// 4. bölüm: İstanbul. Boğaz kıyısından Galata Kulesi'ne.
const ISTANBUL = [
    { ad: "Sarıyer", hat: "Boğaz" },
    { ad: "Bebek", hat: "Boğaz" },
    { ad: "Ortaköy", hat: "Boğaz" },
    { ad: "Kadıköy İskelesi", hat: "Vapur" },
    { ad: "Üsküdar", hat: "Vapur" },
    { ad: "Eminönü", hat: "Tarihi Yarımada" },
    { ad: "Karaköy", hat: "Beyoğlu" },
    { ad: "İstiklal Caddesi", hat: "Beyoğlu" },
];
// 5. bölüm: Kapadokya. Peri bacaları, yeraltı şehri; sonunda balon.
const KAPADOKYA = [
    { ad: "Nevşehir", hat: "Kapadokya" },
    { ad: "Derinkuyu Yeraltı Şehri", hat: "Kapadokya" },
    { ad: "Mustafapaşa", hat: "Kapadokya" },
    { ad: "Ürgüp", hat: "Kapadokya" },
    { ad: "Avanos", hat: "Çömlekçiler" },
    { ad: "Paşabağ", hat: "Peri Bacaları" },
    { ad: "Uçhisar Kalesi", hat: "Kapadokya" },
    { ad: "Göreme", hat: "Açık Hava Müzesi" },
];
// 6. bölüm: Gaziantep'ten Şanlıurfa'ya; sonunda Göbeklitepe.
const GUNEYDOGU = [
    { ad: "Gaziantep Kalesi", hat: "Gaziantep" },
    { ad: "Bakırcılar Çarşısı", hat: "Gaziantep" },
    { ad: "Zeugma Müzesi", hat: "Gaziantep" },
    { ad: "Halfeti", hat: "Şanlıurfa" },
    { ad: "Birecik", hat: "Şanlıurfa" },
    { ad: "Balıklıgöl", hat: "Şanlıurfa" },
    { ad: "Harran", hat: "Şanlıurfa" },
    { ad: "Urfa Çarşısı", hat: "Şanlıurfa" },
];
// 7. bölüm (final): Ankara sokakları, eve dönüş.
const ANKARA = [
    { ad: "Ulus", hat: "Ankara" },
    { ad: "Hamamönü", hat: "Ankara" },
    { ad: "Kızılay Meydanı", hat: "Ankara" },
    { ad: "Kuğulu Park", hat: "Ankara" },
    { ad: "Tunalı Hilmi", hat: "Ankara" },
    { ad: "Atakule", hat: "Ankara" },
    { ad: "Ayrancı", hat: "Ankara" },
    { ad: "Evin Sokağı", hat: "Son düzlük" },
];
const LAST_LEVEL = 7;
const LV = [
    null,
    { ad: "Ankara Metrosu", yer: "Ankara", renk: "#d8423a", chaser: "Paris", stops: DURAKLAR, slope: 0, head: 0, icon: "🚇",
        intro: "", fadeSub: "", leave: "Metroya bindin, Paris peronda kaldı!", endName: "Kızılay",
        crash: "Trene çarptın!", warn: "TREN GELİYOR!", warnSub: "Zamanında zıpla, çatısına çık!", caught: "Yakaladım seni Lütfi!", pant: "", darkWord: "Ampul patladı!" },
    { ad: "Erciyes Dağı", yer: "Kayseri · Erciyes Dağı", renk: "#e8433a", chaser: "Çemen Paşa", stops: ERCIYES, slope: 0.1, head: 1000, icon: "⛰",
        intro: "Pastırma kokusu... Lütfi bir dilim kaptı! Zirveye koş!", fadeSub: "Yokuş yukarı zirveye koş — Çemen Paşa peşinde!", leave: "Yamaç paraşütüyle Karadeniz'e uçuyorsun!", endName: "Erciyes Zirvesi · 3.917 m",
        crash: "Ratraka çarptın!", warn: "RATRAK GELİYOR!", warnSub: "Zamanında zıpla, üstüne çık!", caught: "Yakaladım gari!", pant: "Pöf... pöf...", darkWord: "Tipi!" },
    { ad: "Karadeniz", yer: "Rize · Karadeniz", renk: "#2e9e5b", chaser: "Hamsi Reis", stops: KARADENIZ, slope: -0.07, head: 1500, icon: "🍃",
        intro: "Hamsi tavası kokusu... Lütfi bir hamsi aşırdı! Denize koş!", fadeSub: "Çay bahçelerinden denize koş — Hamsi Reis peşinde!", leave: "Balıkçı kayığıyla Boğaz'dan İstanbul'a!", endName: "Karadeniz sahili",
        crash: "Çay kamyonuna çarptın!", warn: "KAMYON GELİYOR!", warnSub: "Zamanında zıpla, çuvalların üstüne çık!", caught: "Uy da, yakaladum!", pant: "Deniz! Deniz!", darkWord: "Sis bastı!" },
    { ad: "İstanbul", yer: "İstanbul · Boğaz", renk: "#c0392b", chaser: "Simit Ağa", stops: ISTANBUL, slope: 0, head: 1500, icon: "⚓",
        intro: "Taze simit kokusu... Lütfi bir ısırık aldı! Galata'ya koş!", fadeSub: "Boğaz'dan Galata Kulesi'ne koş — Simit Ağa peşinde!", leave: "Gece otobüsüyle Kapadokya'ya!", endName: "Galata Kulesi",
        crash: "Tramvaya çarptın!", warn: "TRAMVAY GELİYOR!", warnSub: "Zamanında zıpla, çatısına çık!", caught: "Yakaladım, susamlı!", pant: "Simiiit!", darkWord: "Lodos!" },
    { ad: "Kapadokya", yer: "Nevşehir · Kapadokya", renk: "#d9822b", chaser: "Testi Paşa", stops: KAPADOKYA, slope: 0.04, head: 1500, icon: "🎈",
        intro: "Testi kebabı kokusu... Lütfi bir kaşık daldı! Balona koş!", fadeSub: "Peri bacalarının arasından balona koş — Testi Paşa peşinde!", leave: "Balonla güneydoğuya süzülüyorsun!", endName: "Balon kalkış alanı",
        crash: "Balon sepetine çarptın!", warn: "BALONLAR İNİYOR!", warnSub: "Zamanında zıpla, sepetlerin üstüne çık!", caught: "Fokur fokur, yakaladım!", pant: "Dur, ben de geleyim!", darkWord: "Yeraltı şehri!" },
    { ad: "Antep–Urfa", yer: "Gaziantep · Şanlıurfa", renk: "#8e44ad", chaser: "Lahmacun Efendi", stops: GUNEYDOGU, slope: 0, head: 1500, icon: "🌶",
        intro: "Lahmacun kokusu... Lütfi bir dilim kopardı! Göbeklitepe'ye koş!", fadeSub: "Çarşılardan Göbeklitepe'ye koş — Lahmacun Efendi peşinde!", leave: "Lahmacun Efendi dürüm oldu! Eve, Ankara'ya...", endName: "Göbeklitepe",
        crash: "Fıstık traktörüne çarptın!", warn: "TRAKTÖR GELİYOR!", warnSub: "Zamanında zıpla, çuvalların üstüne çık!", caught: "Yakaladım, acılı olsun!", pant: "Dur bakalım!", darkWord: "Serap!" },
    { ad: "Ankara Finali", yer: "Ankara · Eve dönüş", renk: "#1d6fb8", chaser: "Hepsi birden", stops: ANKARA, slope: 0, head: 1500, icon: "🏠",
        intro: "Hepsi Ankara'ya kadar gelmiş! Lütfi, eve koş!", fadeSub: "Final: bütün kovalayanlar peşinde, eve koş!", leave: "", endName: "Ev, tatlı ev",
        crash: "Otobüse çarptın!", warn: "OTOBÜS GELİYOR!", warnSub: "Zamanında zıpla, çatısına çık!", caught: "Yakaladık seni Lütfi!", pant: "Kaçamazsın!", darkWord: "Elektrik kesildi!" },
];
const CHASER = LV.map((l) => (l ? l.chaser : ""));
/** Dünyanın eğimi: 2. bölüm yokuş yukarı, 3. bölüm denize doğru yokuş aşağı (radyan) */
function slopeA() { return LV[g.level].slope; }
function stops() { return LV[g.level].stops; }
/** 3. bölümde denize ne kadar yaklaşıldı (0–1) */
function sea01() { return g.win >= 0 ? 1 : Math.min(1, g.distance / (8 * (STATION_EVERY + STATION_LEN + viewW + 100))); }
function fmtM(m) { return String(Math.round(m)).replace(/\B(?=(\d{3})+$)/, "."); }
/** 2. bölümde şu anki yükseklik (m): son geçilen kapıdan sonrakine doğru artar */
function altM() {
    if (g.level !== 2)
        return 0;
    if (g.win >= 0)
        return SUMMIT_M;
    return g.legFrom + (g.legTo - g.legFrom) * Math.max(0, Math.min(1, (g.distance - g.legStart) / g.legLen));
}
function hatRengi(hat) {
    if (g.level >= 2)
        return LV[g.level].renk;
    if (hat.indexOf("M2") === 0)
        return "#2f8fe0";
    if (hat.indexOf("M3") === 0)
        return "#3fb06a";
    return "#d8423a"; // M1
}
// ---------- Ayarlar ----------
const GRAVITY = 2400;
const JUMP_V = 780; // tek zıplama (çift zıplama kaldırıldı)
const FAST_FALL_V = -1300; // havada aşağı kaydırınca hızlı iniş
const SLIDE_T = 0.62; // eğilip kayma süresi (sn)
const GAP_START = 170; // Paris ile aradaki başlangıç mesafesi
const GAP_MAX = 220;
const GAP_CATCH = 30; // bunun altına düşerse yakalanırsın
const STATION_LEN = 1600; // istasyon peronunun uzunluğu
const STATION_EVERY = 5200;
const TRAIN_ROOF = 95; // tren çatısının raydan yüksekliği
const TRAIN_V = 170; // trenin kendi hızı (karşıdan gelir)
const CAR_LEN = 300;
const OUT = "#2b2233"; // çizgi film dış hattı
// Zorluk ayarları (tek yerde). Bot ile ölçülür; ayrıntı README'de.
export const TUNE = {
    dScore: 2000, // bu skorda zorluk en üst seviyeye ulaşır
    p0: 9, p1: 12.5, // Paris'in baskısı: p0 + p1 * zorluk, birim/sn (12 → 14 arası çok keskin!)
    rec: 7, // temiz koşuda mesafenin kendiliğinden açılması (birim/sn)
    cookie: 7, // her çerezin Paris'i geri itmesi
    h0: 42, h1: 18, // engele çarpınca kaybedilen mesafe
    s0: 470, s1: 220, // engel aralığı alt sınırı: s0 - s1 * zorluk + hız * 0.3
    r0: 420, r1: 260, // engel aralığı genişliği
    combo: 0.35, // art arda iki engel olasılığı × zorluk
    station: 20, // durak geçince Paris geri itilir
    low0: 0.18, low1: 0.14, // tavandan sarkan (eğilmeli) engel olasılığı
    ped0: 0.12, ped1: 0.10, // karşıdan gelen yaya olasılığı
    trainFirst: 7000, // ilk trenin geleceği mesafe
    train0: 9000, train1: 4000, // trenler arası mesafe: train0 - train1 * zorluk (+ rastgele 3000)
    trainBonus: 15, // trenin üstünden geçince Paris geri itilir
    potScore: 1500, // bu skordan sonra Paris arkadan patates yuvarlar
    pot0: 9, pot1: 4, // patatesler arası süre: pot0 - pot1 * zorluk (+ rastgele 4 sn)
    darkScore: 700, // bu skordan sonra tünelde ara sıra ampul patlar, kısa süre karanlık olur (2. bölümde tipi)
    lv2Head: 1000, // 2. bölüm bu kadar "ilerlemiş" sayılır: daha zor başlar
    lv3Head: 1500, // 3. bölüm daha da zor başlar
    lv1Bonus: 500, summitBonus: 1000, finalBonus: 2000,
    ease: 0.95, easeFinal: 0.90, // zorluk çarpanı (1 = eski zorluk)
};
const isLow = (k) => k === 4 || k === 5 || k === 7 || k === 8 || k === 9;
const POT_V = 240; // yuvarlanan patatesin koşucuya yetişme hızı
const CAUGHT_T = 2.6, CRASH_T = 2.0; // yakalanma / trene çarpma animasyon süreleri
const g = {
    time: 0, speed: 280, distance: 0, bonus: 0, score: 0, cookies: 0,
    gap: GAP_START,
    runY: 0, vy: 0, floor: 0, slide: 0, slideQ: false, phase: 0, stumble: 0,
    obstacles: [],
    treats: [],
    popups: [],
    nextObstacle: 600, nextCookie: 300,
    station: null,
    outdoor: null, sky: 0,
    stationIdx: 1, stationDir: 1, nextStationAt: 3600, lastStation: "Koru",
    train: null, nextTrainAt: 7000, trains: 0,
    banner: "", bannerSub: "", bannerColor: "#1f4e9c", bannerLife: 0,
    duckHint: 0, lowSeen: 0,
    dark: -1, darkNext: 30, throwT: -1, throwNext: 8,
    bag: null,
    fly: null,
    trainBrake: 0,
    shake: 0, caught: -1, crash: false, startedAt: 0, bgOff: 0,
    parts: [], streak: 0, lastCookieT: -9, growlT: 0, flicker: -1, flickerT: 0,
    // Bölümler
    level: 1, lvStart: 0, fromLevel1: false,
    endTrain: null,
    board: -1, win: -1, slip: -1, fade: 0, said: "",
    story: -1, storyT: 0, sofra: -1, lvCookies: 0, starN: 0, starT: -1, starC: 0, line: "", lineT: 10, lineLife: 0,
    summitAt: Infinity, summit: null,
    legFrom: 2150, legTo: 2350, legStart: 0, legLen: 1,
};
function resetGame(lvl = 1, keep = false) {
    const keepScore = keep ? g.score : 0, keepCookies = keep ? g.cookies : 0;
    g.level = lvl;
    g.fromLevel1 = keep;
    g.time = 0;
    g.speed = 280;
    g.distance = 0;
    g.bonus = 0;
    g.score = 0;
    g.cookies = 0;
    g.gap = GAP_START;
    g.runY = 0;
    g.vy = 0;
    g.floor = 0;
    g.slide = 0;
    g.slideQ = false;
    g.phase = 0;
    g.stumble = 0;
    g.obstacles = [];
    g.treats = [];
    g.popups = [];
    g.nextObstacle = 700;
    g.nextCookie = 250;
    g.outdoor = null;
    g.sky = skyMode();
    g.station = null;
    g.stationIdx = 1;
    g.stationDir = 1;
    g.nextStationAt = 3600;
    g.train = null;
    g.nextTrainAt = TUNE.trainFirst;
    g.trains = 0;
    const L = stops();
    g.lastStation = L[0].ad;
    if (lvl >= 2)
        setBanner(lvl + ". Bölüm · " + LV[lvl].ad, LV[lvl].intro, LV[lvl].renk, 3);
    else
        setBanner(L[0].ad + "'dan hareket", "Sonraki durak: " + L[1].ad, hatRengi(L[0].hat), 2.4);
    g.bonus = keepScore;
    g.cookies = keepCookies;
    g.score = keepScore;
    g.lvStart = keepScore;
    g.lvCookies = keepCookies;
    g.starT = -1;
    g.story = -1;
    g.sofra = -1;
    g.lineT = 9 + Math.random() * 5;
    g.lineLife = 0;
    g.endTrain = null;
    g.board = -1;
    g.win = -1;
    g.slip = -1;
    g.fade = keep ? 1 : 0;
    g.said = "";
    g.summitAt = Infinity;
    g.summit = null;
    g.legFrom = ERCIYES[0].m;
    g.legTo = ERCIYES[1].m;
    g.legStart = 0;
    g.legLen = 3600 + (viewW + 20 - runnerX) + STATION_LEN;
    g.duckHint = 0;
    g.lowSeen = 0;
    g.dark = -1;
    g.darkNext = 25 + Math.random() * 10;
    g.throwT = -1;
    g.throwNext = 3;
    g.bag = null;
    g.fly = null;
    g.shake = 0;
    g.caught = -1;
    g.crash = false;
    g.startedAt = performance.now();
    g.bgOff = 0;
    g.parts = [];
    g.streak = 0;
    g.lastCookieT = -9;
    g.growlT = 3;
    g.flicker = -1;
    g.flickerT = 2;
}
function setBanner(text, sub, color, life) {
    g.banner = text;
    g.bannerSub = sub;
    g.bannerColor = color;
    g.bannerLife = life;
}
/** Bölüm içindeki ilerleme (zorluk ve olayların eşiği buna bakar) */
function prog() { return g.score - g.lvStart + (g.level === 2 ? TUNE.lv2Head : g.level === 3 ? TUNE.lv3Head : LV[g.level].head); }
/** Kolaylık çarpanı: tüm bölümler %5, final bölümü %10 daha kolay */
function ease() { return g.level === LAST_LEVEL ? TUNE.easeFinal : TUNE.ease; }
function difficulty() { return Math.min(1, prog() / TUNE.dScore) * ease(); }
function rand(a, b) { return a + Math.random() * (b - a); }
function canAct() {
    return state === "PLAYING" && g.caught < 0 && g.board < 0 && g.win < 0 && performance.now() - g.startedAt >= 150; // "Başla" dokunuşu zıplatmasın
}
const onFloor = () => g.runY <= g.floor + 0.01 && g.vy <= 0;
function jump() {
    if (!canAct())
        return;
    if (onFloor()) {
        g.vy = JUMP_V;
        g.slide = 0;
        g.slideQ = false;
        sfx.jump();
    }
}
/** Aşağı kaydırma: yerdeyse eğilip kayar, havadaysa hızla iner ve yere değince kayar. */
function duck() {
    if (!canAct())
        return;
    if (onFloor()) {
        if (g.slide <= 0)
            sfx.slide();
        g.slide = SLIDE_T;
    }
    else {
        g.vy = Math.min(g.vy, FAST_FALL_V);
        g.slideQ = true;
    }
}
// ---------- Güncelleme ----------
function update(dt) {
    g.time += dt;
    if (g.starT >= 0)
        g.starT += dt;
    if (g.story >= 0) {
        g.storyT += dt;
        return;
    }
    if (g.sofra >= 0) {
        g.fade = Math.max(0, 1 - g.sofra / 0.6);
        updateSofra(dt);
        return;
    }
    if (g.bannerLife > 0)
        g.bannerLife -= dt;
    if (g.duckHint > 0)
        g.duckHint -= dt;
    if (g.shake > 0)
        g.shake = Math.max(0, g.shake - dt);
    // Yakalanma / trene çarpma animasyonu
    if (g.caught >= 0) {
        const prev = g.caught;
        g.caught += dt;
        if (g.dark >= 0)
            g.dark = Math.max(g.dark, 1.9) + dt; // karanlık hemen kalksın
        if (!g.crash) {
            // Paris öne atılır, yakalar, başının üstüne kaldırır; çerez külahı düşer, çerezler saçılır
            g.gap = Math.max(-6, g.gap - 320 * dt);
            g.runY = Math.max(g.floor, g.runY - 400 * dt);
            if (prev < 0.45 && g.caught >= 0.45) {
                sfx.grab();
                g.shake = 0.35;
                g.bag = { x: runnerX - 20, y: groundY - 150, vx: 70, vy: -260, rot: 0 };
            }
            if (prev < 0.75 && g.caught >= 0.75)
                sfx.laugh();
        }
        else {
            // Trene çarptı: adam havaya savrulur, tren fren yapıp durur
            if (prev < 1.0 && g.caught >= 1.0)
                sfx.laugh();
            const f = g.fly;
            if (f) {
                f.vy -= GRAVITY * 0.55 * dt;
                f.x += f.vx * dt;
                f.y += f.vy * dt;
                if (f.y <= 0) {
                    f.y = 0;
                    f.vy = Math.abs(f.vy) > 260 ? -f.vy * 0.3 : 0;
                    f.vx *= 0.3;
                    if (f.vy === 0)
                        f.rot = Math.PI / 2;
                }
                else
                    f.rot += 10 * dt;
                // Paris'in ayaklarının dibine düşsün (ekrandan çıkmasın)
                const parisFront = runnerX - 18 - g.gap * Math.min(1, (runnerX - 90) / GAP_MAX);
                if (f.x < parisFront + 20) {
                    f.x = parisFront + 20;
                    f.vx = 0;
                }
            }
            const tr = g.train;
            if (tr && g.trainBrake > 0) {
                tr.x -= g.trainBrake * dt;
                g.trainBrake = Math.max(0, g.trainBrake - 1300 * dt);
                if (Math.random() < 0.8)
                    burst(tr.x + Math.random() * 200, groundY - 2, 1, { colors: ["#ffe15a", "#ffb347"], speed: 160, up: 1, kind: 2, life: 0.35, grav: 600, vx: 160 });
            }
        }
        const b = g.bag;
        if (b) {
            b.vy += 1400 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.rot += b.vx * 0.03 * dt;
            if (b.y > groundY - 8) {
                b.y = groundY - 8;
                if (b.vy > 150) {
                    burst(b.x, b.y - 6, 7, { colors: ["#d99a4e", "#a8692c", "#ffcf6e"], speed: 150, up: 1.2, kind: 3, life: 0.8, grav: 900 });
                    sfx.land();
                }
                b.vy = -b.vy * 0.35;
                b.vx *= 0.6;
            }
        }
        for (const p of g.popups) {
            p.life -= dt;
            p.y -= 40 * dt;
        }
        updateParts(dt, 0);
        if (g.caught > (g.crash ? CRASH_T : CAUGHT_T))
            endGame();
        return;
    }
    if (g.board >= 0) {
        updateBoard(dt);
        return;
    }
    if (g.win >= 0) {
        updateWin(dt);
        return;
    }
    if (g.fade > 0)
        g.fade = Math.max(0, g.fade - dt * 1.4);
    updateLine(dt);
    const d = difficulty();
    const targetSpeed = 280 + 250 * d;
    g.speed += (targetSpeed - g.speed) * Math.min(1, dt * 0.8);
    if (g.stumble > 0)
        g.stumble = Math.max(0, g.stumble - dt);
    if (g.slide > 0)
        g.slide = Math.max(0, g.slide - dt);
    const v = g.speed * (g.stumble > 0 ? 0.65 : 1);
    const dx = v * dt;
    g.distance += dx;
    g.bgOff += dx;
    g.phase += dt * (8 + v / 40);
    // Tren: karşıdan gelir; çatısı yükseltilmiş zemin gibidir
    const tr = g.train;
    let floor = 0;
    if (tr) {
        tr.x -= dx + TRAIN_V * dt;
        if (tr.x < runnerX + 12 && tr.x + tr.len > runnerX - 12)
            floor = TRAIN_ROOF;
    }
    g.floor = floor;
    // Zıplama fiziği (runY: raydan yükseklik)
    const prevY = g.runY;
    if (g.runY > floor || g.vy > 0) {
        g.vy -= GRAVITY * dt;
        g.runY += g.vy * dt;
    }
    if (g.runY < floor || (g.runY <= floor && g.vy < 0)) {
        if (prevY >= floor - 18) {
            const fell = prevY > floor + 8;
            g.runY = floor;
            g.vy = 0;
            if (g.slideQ) {
                g.slide = SLIDE_T;
                g.slideQ = false;
                sfx.slide();
            }
            else if (fell && !(floor > 0 && tr && !tr.rode)) {
                sfx.land();
                dust(runnerX, groundY - floor, 4);
            }
            if (floor > 0 && tr && !tr.rode) {
                sfx.roof();
                sfx.surf();
                haptic.roof();
                burst(runnerX, groundY - floor, 10, { colors: ["#ffe15a", "#fff7c2"], speed: 160, up: 1, kind: 2, life: 0.4 });
                tr.rode = true;
                g.trains++;
                g.bonus += 50;
                g.gap = Math.min(GAP_MAX, g.gap + TUNE.trainBonus);
                addPopup(runnerX, groundY - floor - 80, "Tren sörfü! +50", "#7cf29a");
            }
        }
        else {
            // Trenin önüne çarptı
            g.caught = 0;
            g.crash = true;
            g.shake = 0.7;
            g.stumble = 1;
            g.fly = { x: runnerX, y: g.runY, vx: -230, vy: 560, rot: 0 };
            g.trainBrake = g.speed + TRAIN_V;
            sfx.screech();
            haptic.crash();
            sfx.crash();
            burst(runnerX + 12, groundY - g.runY - 34, 26, { colors: ["#ffe15a", "#ff8a65", "#dfe5ea", "#9aa5b1"], speed: 320, up: 0.6, kind: 3, life: 0.9, grav: 900 });
            addPopup(runnerX, groundY - 90, "Bam!", "#ff6b5b");
            return;
        }
    }
    // Paris: sürekli bastırır, temiz koşu ve çerezler mesafeyi açar
    // Müzik ve Paris'in sesleri tehlikeye göre
    const danger = dangerLevel();
    music.set(Math.min(1, (g.speed - 280) / 250), danger);
    g.growlT -= dt;
    if (danger > 0.68 && g.growlT <= 0) {
        sfx.growl();
        g.growlT = 4 + Math.random() * 3;
    }
    // Ampul patlaması: tünelde kısa süre karanlık
    if (g.dark >= 0) {
        const was = g.dark;
        g.dark += dt;
        if (was < 1.9 && g.dark >= 1.9 && g.level === 1)
            sfx.lightsOn();
        if (g.level === 4 && g.dark < 2.2)
            g.gap -= 5 * dt; // lodos koşucuyu geri iter
        if (g.dark > 2.4)
            g.dark = -1;
    }
    else if (prog() >= TUNE.darkScore && !g.station && !g.train && !g.endTrain && !g.summit && g.distance < g.summitAt - 1500
        && (g.level >= 2 || (!outdoorAt(runnerX) && !outdoorAt(viewW)))) {
        g.darkNext -= dt;
        if (g.darkNext <= 0 && g.level >= 4) {
            g.dark = 0;
            g.darkNext = 20 + Math.random() * 14;
            haptic.station();
            if (g.level === 4)
                sfx.wind();
            else if (g.level === 5)
                sfx.bulb();
            else if (g.level === 6)
                sfx.heat();
            else
                sfx.bulb();
            addPopup(runnerX + 60, groundY - 150, LV[g.level].darkWord, g.level === 6 ? "#ffd27a" : "#ffffff");
        }
        else if (g.darkNext <= 0 && g.level === 3) {
            // Karadeniz sisi: çisenti ile birlikte her yer griye bürünür
            g.dark = 0;
            g.darkNext = 20 + Math.random() * 14;
            sfx.rain();
            haptic.station();
            addPopup(runnerX + 60, groundY - 150, "Sis bastı!", "#e6ecf0");
        }
        else if (g.darkNext <= 0 && g.level === 2) {
            // Tipi: rüzgâr kar savurur, birkaç saniye göz gözü görmez
            g.dark = 0;
            g.darkNext = 20 + Math.random() * 14;
            sfx.wind();
            haptic.station();
            addPopup(runnerX + 60, groundY - 150, "Tipi!", "#ffffff");
        }
        else if (g.darkNext <= 0) {
            g.dark = 0;
            g.darkNext = 22 + Math.random() * 14;
            sfx.bulb();
            haptic.station();
            const lx = runnerX + 110, ly = groundY - 212;
            burst(lx, ly, 14, { colors: ["#ffe15a", "#fff7c2", "#ffffff"], speed: 220, up: -0.3, kind: 2, life: 0.5, grav: 700 });
            burst(lx, ly, 6, { colors: ["#cfe8ff", "#ffffff"], speed: 120, up: -0.5, kind: 3, life: 0.8, grav: 900 });
            addPopup(lx, ly + 40, "Ampul patladı!", "#ffe15a");
        }
    }
    // Paris arkadan patates yuvarlar (belli bir skordan sonra)
    if (g.throwT >= 0) {
        g.throwT += dt;
        if (g.throwT >= 0.55) {
            g.throwT = -1;
            const k = Math.min(1, (runnerX - 90) / GAP_MAX);
            const o = ob(runnerX - 18 - g.gap * k - 6, 10, 18, 18);
            o.vx = -(g.speed + POT_V);
            g.obstacles.push(o);
            if (g.level === 3)
                sfx.flop();
            else
                sfx.roll();
            if (g.level === LAST_LEVEL)
                o.seed = Math.floor(Math.random() * 6); // finalde her biri kendi şeyini atar
            g.throwNext = rand(TUNE.pot0 - TUNE.pot1 * d, TUNE.pot0 - TUNE.pot1 * d + 4);
        }
    }
    else if (prog() >= TUNE.potScore && !g.train && !g.endTrain && !g.summit && g.distance < g.summitAt - 1200) {
        g.throwNext -= dt;
        if (g.throwNext <= 0 && g.gap > 75 && onFloor()) {
            // Adil olsun: patates koşucuya ulaştığında önden bir engel de gelmiyorsa fırlat
            const k = Math.min(1, (runnerX - 90) / GAP_MAX);
            const tPot = 0.55 + Math.max(0, (runnerX - 13) - (runnerX - 18 - g.gap * k + 12)) / POT_V;
            const clash = g.obstacles.some((o) => o.kind !== 10 && o.x + o.w > runnerX - 40 && (o.x - runnerX) / Math.max(1, g.speed) < tPot + 0.8);
            if (clash)
                g.throwNext = 0.3;
            else {
                g.throwT = 0;
                sfx.grunt();
                // patates yolda iken önden yeni engel gelmesin (aynı anda zıpla + eğil imkânsız olmasın)
                g.nextObstacle = Math.max(g.nextObstacle, g.speed * (tPot + 0.9) - (viewW + 40 - runnerX));
            }
        }
    }
    // Ara sıra bir tünel lambası titrer
    g.flickerT -= dt;
    if (g.flickerT <= 0) {
        g.flicker = g.flicker < 0 ? Math.floor(Math.random() * 4) : -1;
        g.flickerT = g.flicker < 0 ? 3 + Math.random() * 5 : 0.8;
    }
    const pressure = TUNE.p0 * ease() + TUNE.p1 * d;
    g.gap = Math.min(GAP_MAX, g.gap + (TUNE.rec - pressure) * dt);
    // İstasyon ve tren zamanlaması
    if (!g.station && !g.train && g.distance >= g.nextStationAt)
        spawnStation();
    if (g.level >= 2 && !g.summit && !g.train && g.distance >= g.summitAt)
        g.summit = { x: viewW + 60 };
    const nextEv = Math.min(g.nextStationAt, g.summitAt);
    if (!g.train && !g.station && !g.summit && g.distance >= g.nextTrainAt) {
        if (nextEv - g.distance < 2600)
            g.nextTrainAt = nextEv + STATION_LEN + 1500;
        else
            spawnTrain(d);
    }
    const quiet = g.station !== null || g.train !== null || g.summit !== null ||
        g.distance > nextEv - 900 || g.distance > g.nextTrainAt - 900;
    // Engel üretimi (peronda yalnızca yaya çıkar)
    g.nextObstacle -= dx;
    if (g.nextObstacle <= 0) {
        const st = g.station;
        if (st && !g.train) {
            if (!g.endTrain && st.x < viewW + 40 && st.x + st.len > viewW + 300 && Math.random() < 0.55)
                spawnPed(viewW + 40);
            g.nextObstacle = 0;
        }
        else if (!quiet)
            g.nextObstacle = spawnObstacle(d); // art arda engelin uzunluğu kadar ek boşluk
        else
            g.nextObstacle = 0;
        const minSpace = TUNE.s0 - TUNE.s1 * d + g.speed * 0.3;
        g.nextObstacle += rand(minSpace, minSpace + TUNE.r0 - TUNE.r1 * d);
    }
    // Çerez üretimi
    g.nextCookie -= dx;
    if (g.nextCookie <= 0) {
        if (!g.station && !g.train)
            spawnCookieRow();
        g.nextCookie = rand(520, 900);
    }
    // Hareket + çarpışma
    const footY = groundY - g.runY;
    const sliding = g.slide > 0;
    const rL = runnerX - 13, rR = runnerX + 13, rT = footY - (sliding ? 30 : 64), rB = footY;
    const wallTop = groundY - 230;
    for (const o of g.obstacles) {
        o.x -= dx + o.vx * dt;
        if (o.hit || g.stumble > 0)
            continue;
        const oT = isLow(o.kind) ? wallTop : groundY - o.h + 4;
        const oB = isLow(o.kind) ? groundY - o.h - 4 : groundY;
        if (rR > o.x + 4 && rL < o.x + o.w - 4 && rB > oT && rT < oB) {
            o.hit = true;
            g.stumble = 0.8;
            g.slide = 0;
            g.gap -= TUNE.h0 + TUNE.h1 * d;
            g.shake = 0.3;
            if (o.kind === 6)
                haptic.bump();
            else
                haptic.hit();
            if (g.level >= 4) {
                if (o.kind === 6)
                    sfx.bump();
                else if (g.level === 4 && o.kind === 3)
                    sfx.splash();
                else if (g.level === 5 && (o.kind === 0 || o.kind === 2))
                    sfx.crack();
                else
                    sfx.hit();
                burst(runnerX + 10, footY - 40, 10, { colors: g.level === 4 && o.kind === 3 ? ["#8fd3ff", "#cfeaff", "#5aa9e6"] : ["#ffe15a", "#fff"], speed: 180, up: 0.8, kind: o.kind === 3 && g.level === 4 ? 0 : 1, life: 0.6, grav: 500 });
                addPopup(runnerX, footY - 80, (HIT_WORDS[g.level] || {})[o.kind] || "Ah!", "#ff8a65");
            }
            else if (g.level === 3) {
                if (o.kind === 6 || o.kind === 3)
                    sfx.bump();
                else
                    sfx.hit();
                const leafy = o.kind === 0 || o.kind === 1;
                burst(runnerX + 10, footY - 40, 10, { colors: leafy ? ["#5fae4a", "#3c8a34", "#ffe15a"] : ["#ffe15a", "#fff"], speed: 180, up: 0.8, kind: leafy ? 3 : 1, life: 0.6, grav: 500 });
                const words = { 0: "Çay!", 3: "Möö!", 6: "Pardon teyze!", 5: "Martı!", 7: "Vız vız!", 10: "Hamsi!" };
                addPopup(runnerX, footY - 80, words[o.kind] || "Ah!", "#ff8a65");
            }
            else if (g.level === 2) {
                if (o.kind === 6)
                    sfx.bump();
                else
                    sfx.hit();
                const icy = o.kind === 9 || o.kind === 1 || o.kind === 5;
                burst(runnerX + 10, footY - 40, 10, { colors: icy ? ["#ffffff", "#cfeaff", "#8fd3ff"] : ["#ffe15a", "#fff"], speed: 180, up: 0.8, kind: icy ? 0 : 1, life: 0.6, grav: 500 });
                const words = { 1: "Kardan adam!", 6: "Pardon!", 7: "Gak gak!", 9: "Buz!", 10: "Sucuk!" };
                addPopup(runnerX, footY - 80, words[o.kind] || "Ah!", "#ff8a65");
            }
            else if (o.kind === 9) {
                sfx.splash();
                burst(runnerX + 6, footY - 50, 14, { colors: ["#8fd3ff", "#cfeaff", "#5aa9e6"], speed: 200, up: 0.6, kind: 0, life: 0.6, grav: 900 });
                addPopup(runnerX, footY - 80, "Islandın!", "#8fd3ff");
            }
            else {
                if (o.kind === 6)
                    sfx.bump();
                else
                    sfx.hit();
                burst(runnerX + 10, footY - 40, 8, { colors: ["#ffe15a", "#fff"], speed: 180, up: 0.8, kind: 1, life: 0.6, grav: 500 });
                addPopup(runnerX, footY - 80, o.kind === 6 ? "Pardon!" : o.kind === 10 ? "Patates!" : "Ah!", "#ff8a65");
            }
        }
    }
    // Trenin önüne kalan şeyler kenara savrulur
    if (tr) {
        g.obstacles = g.obstacles.filter((o) => !(o.x + o.w > tr.x && o.x < tr.x + tr.len));
        g.treats = g.treats.filter((c) => c.vx !== 0 || !(c.x > tr.x && c.x < tr.x + tr.len));
    }
    g.obstacles = g.obstacles.filter((o) => o.x + o.w > -60 && !(o.kind === 10 && o.x > viewW + 40));
    const cx = runnerX, cy = footY - (sliding ? 18 : 34);
    for (const c of g.treats) {
        c.x -= dx + c.vx * dt;
        c.spin += dt * 3;
        if (!c.taken && Math.abs(c.x - cx) < 26 && Math.abs(c.y - cy) < 40) {
            c.taken = true;
            g.cookies++;
            g.streak = g.time - g.lastCookieT < 0.7 ? g.streak + 1 : 0;
            g.lastCookieT = g.time;
            sfx.cookie(g.streak);
            burst(c.x, c.y, 6, { colors: ["#ffcf6e", "#fff7c2", "#d99a4e"], speed: 120, up: 0, kind: 1, life: 0.45 });
            g.bonus += 10;
            g.gap = Math.min(GAP_MAX, g.gap + TUNE.cookie);
            addPopup(c.x, c.y - 14, "+10", "#ffcf6e");
        }
    }
    g.treats = g.treats.filter((c) => !c.taken && c.x > -40);
    if (tr && tr.x + tr.len < -120) {
        g.train = null;
        g.nextTrainAt = g.distance + rand(TUNE.train0 - TUNE.train1 * d, TUNE.train0 - TUNE.train1 * d + 3000);
    }
    // 1. bölüm sonu: perondaki metro (kapıya gelince içeri atlanır)
    const et = g.endTrain;
    if (et) {
        et.x -= dx;
        if (et.x + DOOR_X <= runnerX)
            startBoard();
    }
    // 2. bölüm sonu: zirve
    const sm = g.summit;
    if (sm) {
        sm.x -= dx;
        if (sm.x <= runnerX + 60)
            startWin();
    }
    // İstasyon geçişi
    const st = g.station;
    if (st) {
        st.x -= dx;
        if (!st.passed && st.x + st.len < runnerX) {
            st.passed = true;
            const L = stops();
            const durak = L[st.idx];
            g.lastStation = durak.ad;
            g.bonus += 25;
            if (TUNE.station > 0)
                g.gap = Math.min(GAP_MAX, g.gap + TUNE.station);
            addPopup(runnerX, footY - 90, "+25 " + durak.ad, "#7cf29a");
            sfx.chime();
            haptic.station();
            let next = st.idx + g.stationDir;
            let sub = "";
            if (g.level === 2) {
                g.legFrom = durak.m;
                g.legStart = g.distance;
                g.legLen = STATION_EVERY + STATION_LEN + viewW + 100;
                if (next >= L.length) {
                    // Son kamp geçildi: sırada zirve
                    g.legTo = SUMMIT_M;
                    g.legLen = 80 + STATION_EVERY * 0.8 + viewW;
                    g.stationIdx = -1;
                    setBanner("Son tırmanış!", "Erciyes Zirvesi · 3.917 m", "#e8433a", 2.6);
                }
                else {
                    g.legTo = L[next].m;
                    g.stationIdx = next;
                    setBanner("Sonraki: " + L[next].hat, L[next].ad, "#e8433a", 2.2);
                }
            }
            else if (g.level >= 3) {
                if (next >= L.length) {
                    g.stationIdx = -1;
                    setBanner("Son düzlük!", LV[g.level].endName, LV[g.level].renk, 2.6);
                }
                else {
                    g.stationIdx = next;
                    setBanner("Sonraki · " + L[next].hat, L[next].ad, LV[g.level].renk, 2.2);
                }
            }
            else {
                if (next < 0 || next >= L.length) {
                    g.stationDir = -g.stationDir;
                    next = st.idx + g.stationDir;
                    sub = "Hat sonu! Geri dönüyoruz";
                }
                g.stationIdx = next;
                setBanner(sub || "Sonraki durak", L[next].ad, hatRengi(L[next].hat), 2.2);
            }
        }
        if (st.x + st.len < -80) {
            g.station = null;
            g.nextStationAt = g.distance + STATION_EVERY;
            if (g.level >= 2 && st.idx === stops().length - 1) {
                g.nextStationAt = Infinity;
                g.summitAt = g.distance + STATION_EVERY * 0.8;
            }
            // Bazı duraklar arası açık havadan geçer (M1'in Batıkent tarafı ve M3 gerçekten yer üstünde)
            const key = Math.min(st.idx, g.stationIdx);
            if (g.level === 1 && (key >= 16 || key % 3 === 1))
                g.outdoor = { x: viewW + 60, len: STATION_EVERY - 700 };
        }
    }
    const od = g.outdoor;
    if (od) {
        od.x -= dx;
        if (od.x + od.len < -100)
            g.outdoor = null;
    }
    for (const p of g.popups) {
        p.life -= dt;
        p.y -= 40 * dt;
    }
    updateParts(dt, dx);
    // Tren tekerleklerinden kıvılcım
    if (tr && tr.x < viewW && Math.random() < 0.5) {
        const wx = tr.x + Math.random() * Math.min(tr.len, viewW - tr.x);
        burst(wx, groundY - 2, 1, { colors: ["#ffe15a", "#ffb347"], speed: 140, up: 1, kind: 2, life: 0.3, grav: 600, vx: 120 });
    }
    g.popups = g.popups.filter((p) => p.life > 0);
    g.score = Math.floor(g.distance / 30) + g.bonus;
    if (g.gap <= GAP_CATCH) {
        sfx.grab();
        g.caught = 0;
        g.shake = 0.5;
        haptic.caught();
    }
}
const HIT_WORDS = {
    4: { 0: "Balıklar!", 1: "Simitler!", 2: "Kestane!", 3: "Hoop, denize!", 4: "Çamaşır!", 5: "Martı!", 6: "Pardon hamal abi!", 7: "Fenerler!", 10: "Simit!" },
    5: { 0: "Çat!", 1: "Kaya!", 2: "Çömlekler!", 3: "Taşlar!", 4: "Sepet!", 5: "Güvercin!", 6: "ATV!", 7: "Kemer!", 10: "Çömlek!" },
    6: { 0: "İsot!", 1: "Bakır!", 2: "Tepsi!", 3: "Kilim!", 4: "Tencereler!", 5: "Güvercin!", 6: "Pardon!", 7: "Halı!", 10: "Fıstık!" },
    7: { 0: "Miyav!", 1: "Duba!", 2: "Gevrek!", 3: "Çukur!", 4: "Bayraklar!", 5: "Kuğu!", 6: "Pardon!", 7: "Pankart!", 10: "Aaa!" },
};
// ---------- Bölüm sonları ----------
const DOOR_X = 135; // ön vagonun ilk kapısının ortası (trenin burnundan)
const BOARD_GAP = 112; // binişte Paris'in durduğu mesafe: trenin burnunun önü
/** Açılmış en yüksek bölüm (1. bölüm hep açık; bir bölüm bitince sonraki kalıcı olarak açılır) */
export function openLevel() { return Math.max(1, Math.min(LAST_LEVEL, getNum(KEYS.cerezUnlocked, 1))); }
function unlockLevel(n) { if (n <= LAST_LEVEL && n > openLevel())
    setNum(KEYS.cerezUnlocked, n); }
function startBoard() {
    g.board = 0;
    unlockLevel(2);
    awardStars();
    g.runY = 0;
    g.vy = 0;
    g.slide = 0;
    g.slideQ = false;
    g.stumble = 0;
    g.dark = -1;
    g.throwT = -1;
    g.obstacles = g.obstacles.filter((o) => o.kind !== 10);
    g.bonus += TUNE.lv1Bonus;
    g.score = Math.floor(g.distance / 30) + g.bonus;
    addPopup(runnerX, groundY - 120, "1. Bölüm tamam! +" + TUNE.lv1Bonus, "#7cf29a");
    sfx.surf();
    haptic.roof();
}
function updateBoard(dt) {
    const prev = g.board;
    g.board += dt;
    const t = g.board, et = g.endTrain;
    if (prev < 0.35 && t >= 0.35)
        sfx.doors();
    et.door = t < 0.45 ? 1 : Math.max(0, 1 - (t - 0.45) / 0.4);
    // Paris kapıya kadar koşar, cama yapışır
    // Paris trenin burnuna kadar koşar (kapıdaki koşucuyu kapatmasın), trene vurur
    const was = g.gap, stopAt = BOARD_GAP;
    g.gap = g.gap > stopAt ? Math.max(stopAt, g.gap - 190 * dt) : Math.min(stopAt, g.gap + 160 * dt);
    if (was !== stopAt && g.gap === stopAt) {
        g.shake = 0.25;
        sfx.bump();
        haptic.bump();
    }
    if (prev < 1.8 && t >= 1.8)
        sfx.depart();
    if (t > 1.8) {
        et.v = Math.min(900, et.v + 480 * dt);
        et.x += et.v * dt;
    }
    if (prev < 2.7 && t >= 2.7)
        sfx.growl();
    if (t > 3.7)
        g.fade = Math.min(1, (t - 3.7) / 0.6);
    for (const p of g.popups) {
        p.life -= dt;
        p.y -= 40 * dt;
    }
    g.popups = g.popups.filter((p) => p.life > 0);
    updateParts(dt, 0);
    if (t >= 4.8) {
        resetGame(2, true);
        music.start(1);
    }
}
function startWin() {
    g.win = 0;
    unlockLevel(g.level + 1);
    awardStars();
    g.slide = 0;
    g.slideQ = false;
    g.stumble = 0;
    g.dark = -1;
    g.throwT = -1;
    g.obstacles = [];
    g.bonus += TUNE.summitBonus;
    g.score = Math.floor(g.distance / 30) + g.bonus;
    const last = g.level === LAST_LEVEL;
    if (last) {
        g.bonus += TUNE.finalBonus - TUNE.summitBonus;
        g.score = Math.floor(g.distance / 30) + g.bonus;
    }
    addPopup(runnerX, groundY - 130, (["", "", "Zirve! +", "Sahil! +", "Galata! +", "Balon! +", "Göbeklitepe! +", "Evdesin! +"][g.level]) + (last ? TUNE.finalBonus : TUNE.summitBonus), "#7cf29a");
    music.stop();
    sfx.fanfare();
    haptic.station();
}
function updateWin(dt) {
    const prev = g.win;
    g.win += dt;
    const t = g.win;
    if (g.level === 3) {
        updateSeaWin(dt, prev);
        return;
    }
    if (g.level >= 4) {
        updateLevelWin(dt, prev);
        return;
    }
    // Koşucu sevinçten zıplar; sonra yamaç paraşütüyle Karadeniz'e uçar
    if (t < 3.0) {
        g.vy -= GRAVITY * 0.8 * dt;
        g.runY += g.vy * dt;
        if (g.runY <= 0) {
            g.runY = 0;
            g.vy = t > 0.3 && t < 2.6 ? 520 : 0;
        }
    }
    else {
        if (prev < 3.0) {
            sfx.wind();
            g.runY = 0;
            g.vy = 0;
        }
        const k = t - 3.0;
        g.runY = 40 * k + 70 * k * k; // yükselir
    }
    // Konfeti
    if (t < 3.2 && Math.random() < 0.35) {
        burst(runnerX + rand(-60, 160), groundY - rand(150, 230), 6, { colors: ["#e8433a", "#ffe15a", "#2f8fe0", "#7cf29a", "#ffffff"], speed: 120, up: 0.2, kind: 3, life: 1.4, grav: 260 });
    }
    if (g.slip < 0) {
        g.gap = Math.max(80, g.gap - 150 * dt); // Çemen Paşa nefes nefese yetişir
        if (prev < 2.3 && t >= 2.3) {
            g.slip = 0;
            sfx.slip();
            g.shake = 0.3;
        }
    }
    else {
        g.slip += dt;
        if (Math.random() < 0.7)
            burst(runnerX - 18 - g.gap * Math.min(1, (runnerX - 90) / GAP_MAX) - 58 - slipDist(), groundY - 4, 2, { colors: ["#ffffff", "#e6f0ff"], speed: 120, up: 1, kind: 0, life: 0.6, grav: 500 });
    }
    for (const p of g.popups) {
        p.life -= dt;
        p.y -= 40 * dt;
    }
    g.popups = g.popups.filter((p) => p.life > 0);
    updateParts(dt, 0);
    if (t > 4.1)
        g.fade = Math.min(1, (t - 4.1) / 0.6);
    if (t >= 5.3) {
        resetGame(3, true);
        music.start(2);
    }
}
/** 2. bölüm sonunda koşucunun paraşütle uçtuğu yatay mesafe */
function glideX() { const k = Math.max(0, g.win - 3.0); return 60 * k + 120 * k * k; }
/** 3. bölüm sonu: Hamsi Reis koşucunun üstünden denize atlar, balıkçı ağına düşer */
function updateSeaWin(dt, prev) {
    const t = g.win;
    // önce sevinir, Hamsi Reis atlarken bakar, ağa düşünce yine zıplar
    const celebrate = (t > 0.3 && t < 1.3) || (g.slip >= LEAP_T + 1.2 && t < 4.3);
    g.vy -= GRAVITY * 0.8 * dt;
    g.runY += g.vy * dt;
    if (g.runY <= 0) {
        g.runY = 0;
        g.vy = celebrate ? 520 : 0;
    }
    if (t < 1.3 && Math.random() < 0.35) {
        burst(runnerX + rand(-60, 160), groundY - rand(150, 230), 6, { colors: ["#e8433a", "#ffe15a", "#2f8fe0", "#7cf29a", "#ffffff"], speed: 120, up: 0.2, kind: 3, life: 1.4, grav: 260 });
    }
    if (g.slip < 0) {
        g.gap = Math.max(70, g.gap - 160 * dt); // Hamsi Reis yetişir, denizi görür
        if (prev < 1.5 && t >= 1.5) {
            g.slip = 0;
            sfx.jump();
        }
    }
    else {
        const was = g.slip;
        g.slip += dt;
        if (was < LEAP_T && g.slip >= LEAP_T) {
            sfx.splash();
            g.shake = 0.3;
            haptic.bump();
            const sx = leapPos()[0];
            burst(sx, groundY + 10, 22, { colors: ["#8fd3ff", "#ffffff", "#3f8fd0"], speed: 260, up: 1.2, kind: 0, life: 0.9, grav: 700 });
        }
        if (was < LEAP_T + 0.9 && g.slip >= LEAP_T + 0.9) {
            sfx.grab();
            addPopup(leapPos()[0], groundY - 140, "Ağa düştü!", "#ffe15a");
        }
        if (was < LEAP_T + 1.2 && g.slip >= LEAP_T + 1.2)
            sfx.fanfare();
        if (g.slip > LEAP_T + 1.2 && g.slip < LEAP_T + 2.6 && Math.random() < 0.4) {
            burst(runnerX + rand(-60, 160), groundY - rand(150, 230), 6, { colors: ["#e8433a", "#ffe15a", "#2f8fe0", "#7cf29a", "#ffffff"], speed: 120, up: 0.2, kind: 3, life: 1.4, grav: 260 });
        }
    }
    for (const p of g.popups) {
        p.life -= dt;
        p.y -= 40 * dt;
    }
    g.popups = g.popups.filter((p) => p.life > 0);
    updateParts(dt, 0);
    // sonra balıkçı kayığına atlar: İstanbul'a!
    if (prev < 4.6 && t >= 4.6)
        sfx.jump();
    if (prev < 5.2 && t >= 5.2)
        sfx.ferry();
    if (t > 5.4)
        g.fade = Math.min(1, (t - 5.4) / 0.6);
    if (t >= 6.3) {
        resetGame(4, true);
        music.start(3);
    }
}
/** 3. bölüm sonunda kayığın güvertesi (eğik dünyada) */
function boatDeck() {
    const x = (g.summit ? g.summit.x : runnerX + 60) + 300;
    return [x - 34, groundY + 24 + Math.sin(g.time * 2) * 3 - 26];
}
const LEAP_T = 1.1;
const CONFETTI = ["#e8433a", "#ffe15a", "#2f8fe0", "#7cf29a", "#ffffff"];
function confetti() {
    burst(runnerX + rand(-60, 200), groundY - rand(150, 230), 6, { colors: CONFETTI, speed: 120, up: 0.2, kind: 3, life: 1.4, grav: 260 });
}
/** Bölüm sonu yer işaretinin x'i (dünya durmuş halde) */
function endX() { return g.summit ? g.summit.x : runnerX + 60; }
/**
 * 4–7. bölüm sonları. t = g.win, s = g.slip (kovalayanın son gösterisi 1.4 sn'de başlar).
 * 4: martılar Simit Ağa'yı kapıp götürür · 5: koşucu balona biner, Testi Paşa atlar, düşer, çömleği kırılır
 * 6: Lahmacun Efendi dikilitaşa çarpar, sarılıp dürüm olur · 7: koşucu eve girer, hepsi kapıda sıkışır
 */
function updateLevelWin(dt, prev) {
    const t = g.win, lv = g.level;
    const hopping = lv === 5 || lv === 7 ? false : (t > 0.3 && t < 1.2) || (g.slip > 1.0 && t < 4.2);
    g.vy -= GRAVITY * 0.8 * dt;
    g.runY += g.vy * dt;
    if (g.runY <= 0) {
        g.runY = 0;
        g.vy = hopping ? 520 : 0;
    }
    if (lv === 5) {
        if (prev < 0.3 && t >= 0.3)
            sfx.jump();
        if ((prev < 1.2 && t >= 1.2) || (prev < 2.6 && t >= 2.6))
            sfx.burner();
    }
    if (lv === 7 && prev < 0.3 && t >= 0.3)
        sfx.jump();
    if (lv === 7 && prev < 0.95 && t >= 0.95)
        sfx.door();
    if (g.slip < 0) {
        if (lv !== 7)
            g.gap = Math.max(70, g.gap - 160 * dt);
        if (prev < 1.4 && t >= 1.4) {
            g.slip = 0;
            if (lv === 4)
                sfx.gull();
            else
                sfx.jump();
        }
    }
    else {
        const was = g.slip;
        g.slip += dt;
        const at = (x) => was < x && g.slip >= x;
        if (lv === 4 && at(0.7)) {
            sfx.grab();
            addPopup(endX() - 40, groundY - 200, "Martılar kaptı!", "#ffe15a");
        }
        if (lv === 5 && at(1.0)) {
            sfx.crack();
            g.shake = 0.35;
            haptic.bump();
            const [x] = testiFall();
            burst(x, groundY - 40, 22, { colors: ["#b5562a", "#d9822b", "#8a3a18"], speed: 260, up: 1, kind: 1, life: 0.9, grav: 800 });
            addPopup(x, groundY - 150, "Çat!", "#ffe15a");
        }
        if (lv === 6 && at(0.8)) {
            sfx.hit();
            g.shake = 0.35;
            haptic.bump();
            addPopup(endX() + 230, groundY - 210, "Dürüm oldu!", "#ffe15a");
        }
        if (lv === 7 && at(0.6)) {
            sfx.door();
            sfx.crash();
            g.shake = 0.5;
            haptic.caught();
            addPopup(endX() + 60, groundY - 220, "Hepsi kapıda sıkıştı!", "#ffe15a");
        }
        if (at(1.2))
            sfx.fanfare();
        if (g.slip > 1.0 && g.slip < 2.8 && Math.random() < 0.4)
            confetti();
    }
    if (t < 1.2 && Math.random() < 0.35)
        confetti();
    for (const p of g.popups) {
        p.life -= dt;
        p.y -= 40 * dt;
    }
    g.popups = g.popups.filter((p) => p.life > 0);
    updateParts(dt, 0);
    if (lv === LAST_LEVEL) {
        // kapıda sıkışma → karartma → hep beraber sofra
        if (t > 4.4)
            g.fade = Math.min(1, (t - 4.4) / 0.6);
        if (t >= 5.1) {
            g.sofra = 0;
            g.popups = [];
            g.parts = [];
        }
        return;
    }
    if (t > 4.7)
        g.fade = Math.min(1, (t - 4.7) / 0.6);
    if (t >= 5.6) {
        resetGame(lv + 1, true);
        music.start(lv);
    }
}
/** 5. bölüm sonu: balonun yükselişi (yerden yukarı, px) */
function balloonRise() { const k = Math.max(0, g.win - 1.2); return 30 * k * k + 20 * k; }
/** 5. bölüm sonu: Testi Paşa'nın sepete atlayıp düşüşü [x, ayakY, dönüş] */
function testiFall() {
    const s = Math.max(0, g.slip);
    const x0 = runnerX - 18 - g.gap * Math.min(1, (runnerX - 90) / GAP_MAX) - 58;
    const x1 = endX() + 60;
    if (s < 0.55) {
        const k = s / 0.55;
        return [x0 + (x1 - x0) * k, groundY - Math.sin(Math.PI * 0.5 * k) * 150, 0];
    }
    const k = Math.min(1, (s - 0.55) / 0.45);
    return [x1 + 20 * k, groundY - 150 * (1 - k * k), k * 1.6];
}
/** Hamsi Reis'in denize atlayışında konumu [x, ayakY, dönüş] */
function leapPos() {
    const k = Math.min(1, Math.max(0, g.slip) / LEAP_T);
    const x0 = runnerX - 18 - g.gap * Math.min(1, (runnerX - 90) / GAP_MAX) - 58;
    const x1 = (g.summit ? g.summit.x : runnerX + 60) + 200;
    return [x0 + (x1 - x0) * k, groundY - Math.sin(Math.PI * k) * 140 + (k >= 1 ? 40 : 0), k * Math.PI * 1.2];
}
/** Zirvede kayan Çemen Paşa'nın geriye kaydığı mesafe */
function slipDist() { const s = Math.max(0, g.slip); return 60 * s + 520 * s * s; }
function burst(x, y, n, o) {
    var _a;
    if (g.parts.length > 160)
        return;
    for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = o.speed * (0.4 + Math.random() * 0.6);
        g.parts.push({
            x, y, vx: Math.cos(a) * sp + (o.vx || 0), vy: Math.sin(a) * sp - o.up * o.speed * 0.6,
            life: o.life * (0.6 + Math.random() * 0.4), max: o.life, size: 2 + Math.random() * 2.5,
            color: o.colors[i % o.colors.length], kind: o.kind, grav: (_a = o.grav) !== null && _a !== void 0 ? _a : 0,
        });
    }
}
function dust(x, y, n) {
    for (let i = 0; i < n; i++) {
        g.parts.push({ x: x - 10 + Math.random() * 20, y: y - 2, vx: -40 - Math.random() * 60, vy: -20 - Math.random() * 30,
            life: 0.4, max: 0.4, size: 3 + Math.random() * 3, color: g.level === 2 ? "rgba(245,250,255,0.9)" : g.level === 3 ? "rgba(130,100,60,0.6)" : "rgba(210,200,180,0.55)", kind: 0, grav: 0 });
    }
}
function updateParts(dt, dx) {
    for (const p of g.parts) {
        p.life -= dt;
        p.vy += p.grav * dt;
        p.x += p.vx * dt - dx;
        p.y += p.vy * dt;
    }
    g.parts = g.parts.filter((p) => p.life > 0);
}
function addPopup(x, y, text, color) {
    g.popups.push({ x, y, text, color, life: 0.9 });
}
function ob(x, kind, w, h) {
    return { x, w, h, kind, hit: false, vx: 0, seed: Math.floor(Math.random() * 1000), out: outdoorAt(x) && outdoorAt(x + w) };
}
function outdoorAt(x) { const o = g.outdoor; return o !== null && x > o.x && x < o.x + o.len; }
/** Gökyüzü telefonun saatine göre: 0 gündüz, 1 gün batımı, 2 gece */
function skyMode() {
    const h = new Date().getHours();
    return h >= 7 && h < 17 ? 0 : h >= 17 && h < 20 ? 1 : 2;
}
function makeGround(x, d) {
    const r = Math.random();
    if (r < 0.32)
        return ob(x, 0, 36, 30); // bavul
    if (r < 0.58)
        return ob(x, 1, 24, 48); // turnike
    if (r < 0.82 || d < 0.15)
        return ob(x, 2, 30, 40); // ıslak zemin levhası
    return ob(x, 3, 72, 30); // iki bavul
}
// 4–7. bölümlerin eğilinecek engelleri: 4 ipte asılı şeyler, 5 kuşlar, 7 tepeden sarkan şey
const LOWS = {
    4: [[4, 0.35, 60, 0], [5, 0.7, 60, 50], [7, 1, 56, 0]], // çamaşır ipi, martılar, fener dizisi
    5: [[4, 0.4, 56, 20], [5, 0.7, 60, 40], [7, 1, 64, 0]], // alçalan balon sepeti, güvercinler, taş kemer
    6: [[4, 0.35, 60, 0], [5, 0.7, 60, 40], [7, 1, 56, 0]], // bakır tencereler, güvercinler, asılı kilim
    7: [[4, 0.35, 60, 0], [5, 0.7, 64, 45], [7, 1, 60, 0]], // bayrak ipi, kuğular, pankart
};
function makeLow(x) {
    // h: alt kenarın raydan yüksekliği (ayakta çarpılır, kayarak altından geçilir)
    g.lowSeen++;
    if (g.lowSeen <= 2)
        g.duckHint = 2.2;
    if (g.level >= 4) {
        // [tür, olasılık eşiği, genişlik, kendi hızı]; kuşlar uçarak gelir
        const r = Math.random();
        const T = LOWS[g.level];
        const [kind, , w, vx] = T.find((e) => r < e[1]) || T[T.length - 1];
        const o = ob(x, kind, w, 42);
        o.vx = vx;
        if (kind === 5) {
            if (g.level === 4)
                sfx.gull();
            else
                sfx.flap();
        }
        return o;
    }
    if (g.level === 3) {
        // Karadeniz: çay taşıyan vargel, martı sürüsü, arı sürüsü
        const r = Math.random();
        if (r < 0.35)
            return ob(x, 4, 56, 42);
        if (r < 0.7) {
            const o = ob(x, 5, 60, 42);
            o.vx = 50;
            sfx.gull();
            return o;
        }
        const o = ob(x, 7, 56, 42);
        o.vx = 30;
        sfx.buzz();
        return o;
    }
    if (g.level === 2) {
        // Erciyes: telesiyej koltuğu, karlı çam dalı, dağ kargaları, buz sarkıtlı saçak
        const r = Math.random();
        if (r < 0.3)
            return ob(x, 4, 56, 42);
        if (r < 0.55) {
            const o = ob(x, 5, 64, 42);
            o.vx = 25;
            return o;
        }
        if (r < 0.8) {
            const o = ob(x, 7, 60, 42);
            o.vx = 40;
            sfx.flap();
            return o;
        }
        return ob(x, 9, 64, 42);
    }
    if (outdoorAt(x) && outdoorAt(x + 80)) {
        // Açık havada tavan yok: alçaktan uçan güvercin sürüsü ya da kopup sarkan katener teli
        if (Math.random() < 0.6) {
            const o = ob(x, 7, 60, 42);
            o.vx = 40;
            sfx.flap();
            return o;
        }
        return ob(x, 8, 46, 42);
    }
    const r = Math.random();
    return r < 0.4 ? ob(x, 4, 58, 42) : r < 0.7 ? ob(x, 5, 44, 42) : ob(x, 9, 52, 42); // 9: patlak su borusu
}
function spawnPed(x) {
    const o = ob(x, 6, 22, 58);
    o.vx = g.level === 2 ? rand(95, 140) : rand(45, 85); // kayakçılar yokuş aşağı hızlı gelir
    if (g.level === 2)
        sfx.swish();
    if (g.level === 3 || g.level === 4 || g.level === 6)
        o.vx = rand(40, 75); // teyze, hamal, çaycı/deve
    if (g.level === 5) {
        o.vx = rand(105, 145);
        o.w = 40;
        o.h = 50;
        sfx.swish();
    } // ATV hızla gelir
    if (g.level === 6 && Math.random() < 0.45)
        o.w = 44; // geniş olan deve
    if (g.level === 7)
        o.vx = rand(60, 100); // işe yetişmeye çalışan memur
    o.seed = Math.floor(Math.random() * 1000);
    g.obstacles.push(o);
}
/** Engel(ler) üretir; art arda ikinci engel eklenirse ilk engelin ötesindeki ek uzunluğu döndürür. */
function spawnObstacle(d) {
    const r = Math.random();
    const pLow = TUNE.low0 + TUNE.low1 * d, pPed = TUNE.ped0 + TUNE.ped1 * d;
    const x = viewW + 40;
    if (r >= pLow && r < pLow + pPed) {
        spawnPed(x);
        return 0;
    }
    const o = r < pLow ? makeLow(x) : makeGround(x, d);
    g.obstacles.push(o);
    const low = isLow(o.kind);
    let extra = 0;
    // Zorlaştıkça art arda ikinci engel
    if (o.kind !== 3 && Math.random() < TUNE.combo * d) {
        const nextLow = Math.random() < 0.4;
        let space;
        if (!low && !nextLow)
            space = rand(24, 60); // tek uzun zıplamayla geçilir
        else if (!low)
            space = g.speed * 0.72 + rand(30, 90); // zıpla, in, eğil
        else if (!nextLow)
            space = g.speed * 0.3 + rand(30, 80); // eğil, kalk, zıpla
        else
            space = rand(10, 40); // tek uzun kayma
        const x2 = x + o.w + space;
        const o2 = nextLow ? makeLow(x2) : Math.random() < 0.5 ? ob(x2, 0, 36, 30) : ob(x2, 2, 30, 40);
        g.obstacles.push(o2);
        extra = x2 + o2.w - x;
    }
    if (low) {
        // Kayarak geçene alçakta çerez
        if (Math.random() < 0.5) {
            for (let i = 0; i < 3; i++)
                g.treats.push({ x: x + o.w / 2 + (i - 1) * 34, y: groundY - 16, taken: false, spin: i, vx: 0 });
        }
    }
    else if (Math.random() < 0.4) {
        // Engelin üstünde zıplama yayı boyunca çerezler
        for (let i = 0; i < 3; i++) {
            g.treats.push({ x: x + o.w / 2 + (i - 1) * 40, y: groundY - o.h - 60 - (i === 1 ? 25 : 0), taken: false, spin: i, vx: 0 });
        }
    }
    g.nextCookie = Math.max(g.nextCookie, 260);
    return extra;
}
function spawnCookieRow() {
    const n = 3 + Math.floor(Math.random() * 3);
    const heights = [30, 30, 75, 115];
    const h = heights[Math.floor(Math.random() * heights.length)];
    const x0 = viewW + 30;
    // engelin içine denk gelmesin
    for (const o of g.obstacles)
        if (o.x > viewW - 40 && (h < 60 || isLow(o.kind)))
            return;
    for (let i = 0; i < n; i++) {
        g.treats.push({ x: x0 + i * 42, y: groundY - h, taken: false, spin: i, vx: 0 });
    }
}
function spawnStation() {
    const idx = g.stationIdx;
    const durak = stops()[idx];
    g.station = { x: viewW + 20, len: STATION_LEN, idx, passed: false };
    if (g.level >= 2)
        setBanner(durak.ad, "İstasyon · " + durak.hat, LV[g.level].renk, 2.6);
    else if (idx === END1) {
        // Son durak: peronda kapıları açık bir metro bekliyor
        g.endTrain = { x: g.station.x + 640, v: 0, door: 1 };
        setBanner(durak.ad, "İstasyon · Son durak! Metroya atla!", hatRengi(durak.hat), 3);
    }
    else
        setBanner(durak.ad, "İstasyon · " + durak.hat, hatRengi(durak.hat), 2.6);
    // Peronda bonus çerezler
    for (let k = 0; k < 3; k++) {
        const base = viewW + 260 + k * 440;
        for (let i = 0; i < 4; i++) {
            g.treats.push({ x: base + i * 40, y: groundY - (k === 1 ? 85 : 32), taken: false, spin: i, vx: 0 });
        }
    }
}
function spawnTrain(d) {
    const cars = d < 0.5 ? 2 : 3;
    const len = cars * CAR_LEN + (cars - 1) * 10;
    // Ekrana girmeden önce ~1,3 sn uyarı (far + "TREN!")
    const x = viewW + 40 + (g.speed + TRAIN_V) * 1.3;
    g.train = { x, len, cars, rode: false, color: g.level >= 2 ? "#e8433a" : hatRengi(stops()[g.stationIdx].hat) };
    [sfx.horn, sfx.horn, sfx.engine, sfx.truck, sfx.tram, sfx.burner, sfx.engine, sfx.bus][g.level]();
    haptic.trainWarn();
    // Çatıda çerezler: üstüne çıkana ödül
    const n = cars * 3;
    for (let i = 0; i < n; i++) {
        g.treats.push({ x: x + 70 + i * (len - 140) / (n - 1), y: groundY - TRAIN_ROOF - 30, taken: false, spin: i, vx: TRAIN_V });
    }
}
// ---------- Çizim ----------
// ---------- Arka plan: metro tüneli ----------
// Değişmeyen katmanlar (tavan, duvar, zemin dolgusu, alt gölge): offscreen'a bir kez çizilir.
function paintStaticBackground() {
    const wallTop = groundY - 230;
    ctx.fillStyle = "#0d0f15";
    ctx.fillRect(0, 0, viewW, viewH);
    if (wallTop > 0) {
        const gr = ctx.createLinearGradient(0, 0, 0, wallTop);
        gr.addColorStop(0, "#07080c");
        gr.addColorStop(1, "#161a24");
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, viewW, wallTop);
    }
    ctx.fillStyle = "#232734";
    ctx.fillRect(0, wallTop, viewW, groundY - wallTop);
    ctx.fillStyle = "#2a2622";
    ctx.fillRect(0, groundY, viewW, viewH - groundY);
    if (viewH - groundY > 40) {
        const gb = ctx.createLinearGradient(0, groundY + 16, 0, viewH);
        gb.addColorStop(0, "rgba(0,0,0,0)");
        gb.addColorStop(1, "rgba(0,0,0,0.55)");
        ctx.fillStyle = gb;
        ctx.fillRect(0, groundY + 16, viewW, viewH - groundY - 16);
    }
}
function drawBackground(off) {
    const wallTop = groundY - 230;
    if (bgLayer)
        ctx.drawImage(bgLayer, 0, 0, viewW, viewH);
    else
        paintStaticBackground();
    // Tünel kaburgaları (yavaş kayar: derinlik hissi)
    const ribGap = 140;
    let o = (off * 0.5) % ribGap;
    ctx.fillStyle = "#1a1d27";
    for (let x = -o; x < viewW + ribGap; x += ribGap)
        ctx.fillRect(x, wallTop, 16, groundY - wallTop);
    // Kablolar
    ctx.fillStyle = "#12141b";
    ctx.fillRect(0, wallTop + 42, viewW, 3);
    ctx.fillRect(0, wallTop + 54, viewW, 3);
    // Tünel lambaları
    const lampGap = 280;
    o = (off * 0.5) % lampGap;
    const lamp0 = Math.floor((off * 0.5) / lampGap);
    for (let x = -o, i = 0; x < viewW + lampGap; x += lampGap, i++) {
        // titreyen lamba: kısa kısa söner
        const dead = g.flicker >= 0 && (lamp0 + i) % 4 === g.flicker && Math.sin(g.time * 47) + Math.sin(g.time * 23) > 0.3;
        if (dead) {
            ctx.fillStyle = "#6b5f45";
            ctx.fillRect(x, wallTop + 18, 20, 6);
            continue;
        }
        // ışık konisi + yerde ışık havuzu
        ctx.fillStyle = "rgba(255, 214, 120, 0.05)";
        ctx.beginPath();
        ctx.moveTo(x - 4, wallTop + 24);
        ctx.lineTo(x + 24, wallTop + 24);
        ctx.lineTo(x + 75, groundY);
        ctx.lineTo(x - 55, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255, 214, 120, 0.09)";
        ctx.beginPath();
        ctx.ellipse(x + 10, groundY + 4, 70, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 214, 120, 0.10)";
        ctx.fillRect(x - 30, wallTop + 8, 80, 50);
        ctx.fillStyle = "#ffd678";
        ctx.fillRect(x, wallTop + 18, 20, 6);
        ctx.fillStyle = "#fff7d6";
        ctx.fillRect(x + 3, wallTop + 19, 14, 2);
    }
}
function drawRails(off) {
    // Zemin: traversler + ray
    const sl = 46;
    const o = off % sl;
    ctx.fillStyle = "#4a3b2c";
    for (let x = -o; x < viewW + sl; x += sl)
        ctx.fillRect(x, groundY + 7, 30, 8);
    ctx.fillStyle = "#8e98a3";
    ctx.fillRect(0, groundY, viewW, 6);
    ctx.fillStyle = "#c9d1da";
    ctx.fillRect(0, groundY, viewW, 2);
}
// ---------- Çizim yardımcıları (çizgi film: dolgu + koyu dış hat) ----------
function limbO(pts, w, color) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++)
        ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = w + 3.5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
}
function fillOut(fill, w = 2.5) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = w;
    ctx.stroke();
}
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ell(x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
// ---------- Uydurma reklam afişleri ----------
const ADS = [
    { title: "PARİS KIZARTMA", sub: "Bizde patates kaçmaz!", bg: "#d8423a", fg: "#fff", icon: 0 },
    { title: "ÇEREZ FIRINI", sub: "Sıcak sıcak, 7/24", bg: "#f5d6a0", fg: "#5a3410", icon: 1 },
    { title: "KOŞAR ADIM", sub: "Ayakkabıda %50!", bg: "#2f8fe0", fg: "#fff", icon: 2 },
    { title: "SIRT ÇANTAM", sub: "Laptop sığar, sen kaç!", bg: "#3fb06a", fg: "#fff", icon: 3 },
    { title: "ANKARA SİMİT", sub: "Kaçarken ye!", bg: "#ffcf6e", fg: "#5a3410", icon: 4 },
    { title: "AYRAN", sub: "Serinle, yavaşlama!", bg: "#e9f4ff", fg: "#1d3f80", icon: 5 },
    { title: "PÜRE DEĞİLİM", sub: "Bir patatesin anıları", bg: "#5b3f8c", fg: "#ffe08a", icon: 6 },
];
function drawPoster(x, y, w, h, i) {
    const list = [ADS, ADS, ADS2, ADS3, ADS4, ADS5, ADS6, ADS7][g.level];
    const ad = list[i % list.length];
    rrect(x - 5, y - 5, w + 10, h + 10, 5);
    fillOut("#3a3f4b", 2.5);
    ctx.fillStyle = ad.bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = ad.fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText(ad.title, w - 8, 13, "900");
    ctx.fillText(ad.title, x + w / 2, y + 12);
    fitText(ad.sub, w - 8, 10, "700");
    ctx.fillText(ad.sub, x + w / 2, y + h - 10);
    const cx = x + w / 2, cy = y + h / 2 + 2;
    if (ad.icon >= 17) {
        drawPosterIcon4(ad.icon, cx, cy);
        return;
    }
    if (ad.icon >= 11) {
        drawPosterIcon3(ad.icon, cx, cy);
        return;
    }
    switch (ad.icon) {
        case 0: // kızartma kutusu
            ctx.fillStyle = "#ffd24a";
            for (let k = -3; k <= 3; k++) {
                ctx.save();
                ctx.translate(cx + k * 4, cy - 6);
                ctx.rotate(k * 0.08);
                ctx.fillRect(-1.8, -14, 3.6, 18);
                ctx.restore();
            }
            ctx.beginPath();
            ctx.moveTo(cx - 16, cy - 4);
            ctx.lineTo(cx + 16, cy - 4);
            ctx.lineTo(cx + 12, cy + 18);
            ctx.lineTo(cx - 12, cy + 18);
            ctx.closePath();
            fillOut("#fff", 2);
            ctx.fillStyle = "#d8423a";
            ctx.fillRect(cx - 9, cy + 3, 18, 5);
            break;
        case 1:
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1.5, 1.5);
            drawCookie(0, 0, 0);
            ctx.restore();
            break;
        case 2: // ayakkabı
            ctx.beginPath();
            ctx.moveTo(cx - 20, cy + 10);
            ctx.lineTo(cx - 18, cy - 8);
            ctx.lineTo(cx - 4, cy - 8);
            ctx.quadraticCurveTo(cx + 2, cy + 2, cx + 18, cy + 2);
            ctx.quadraticCurveTo(cx + 22, cy + 10, cx + 18, cy + 10);
            ctx.closePath();
            fillOut("#ff5d4d", 2);
            ctx.fillStyle = "#fff";
            ctx.fillRect(cx - 20, cy + 7, 40, 4);
            break;
        case 3: // çanta
            rrect(cx - 14, cy - 14, 28, 30, 4);
            fillOut("#2b2f38", 2);
            rrect(cx - 14, cy - 14, 28, 11, 4);
            fillOut("#3d4452", 2);
            ctx.fillStyle = "#f39c12";
            ctx.fillRect(cx - 3, cy - 6, 6, 6);
            break;
        case 4: // simit
            circ(cx, cy, 15);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 12;
            ctx.stroke();
            ctx.strokeStyle = "#c98a3e";
            ctx.lineWidth = 8.5;
            ctx.stroke();
            ctx.fillStyle = "#fff6dc";
            for (let k = 0; k < 10; k++) {
                const a = k * 0.63;
                ctx.fillRect(cx + Math.cos(a) * 15 - 1, cy + Math.sin(a) * 15 - 1, 2, 2);
            }
            break;
        case 5: // ayran bardağı
            ctx.beginPath();
            ctx.moveTo(cx - 11, cy - 15);
            ctx.lineTo(cx + 11, cy - 15);
            ctx.lineTo(cx + 8, cy + 17);
            ctx.lineTo(cx - 8, cy + 17);
            ctx.closePath();
            fillOut("#fff", 2);
            ctx.fillStyle = "#2f8fe0";
            ctx.fillRect(cx - 9, cy - 2, 18, 6);
            break;
        case 7: // mantı tabağı
            ell(cx, cy + 8, 20, 7);
            fillOut("#ffffff", 2);
            for (let k = 0; k < 7; k++) {
                ctx.save();
                ctx.translate(cx - 12 + (k % 4) * 8, cy + 2 + Math.floor(k / 4) * 5);
                ctx.rotate(0.785);
                rrect(-3, -3, 6, 6, 1.5);
                fillOut("#f7e7c0", 1.2);
                ctx.restore();
            }
            ctx.fillStyle = "#d8423a";
            circ(cx - 4, cy + 4, 1.5);
            ctx.fill();
            circ(cx + 6, cy + 6, 1.5);
            ctx.fill();
            break;
        case 8: // at nalı sucuk
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(cx, cy, 13, 0.5, Math.PI * 2 - 0.5);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 11;
            ctx.stroke();
            ctx.strokeStyle = "#9b2a22";
            ctx.lineWidth = 7.5;
            ctx.stroke();
            ctx.fillStyle = "#f3e3d3";
            for (let k = 0; k < 8; k++) {
                const a = 0.8 + k * 0.62;
                circ(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, 1.3);
                ctx.fill();
            }
            break;
        case 9: // salep bardağı + tarçın
            ctx.beginPath();
            ctx.moveTo(cx - 12, cy - 12);
            ctx.lineTo(cx + 12, cy - 12);
            ctx.lineTo(cx + 9, cy + 16);
            ctx.lineTo(cx - 9, cy + 16);
            ctx.closePath();
            fillOut("#ffffff", 2);
            ctx.fillStyle = "#f5e6c8";
            ctx.fillRect(cx - 11, cy - 11, 22, 6);
            ctx.fillStyle = "#a0522d";
            circ(cx, cy - 8, 2.5);
            ctx.fill();
            ctx.strokeStyle = "rgba(160,160,160,0.8)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - 4, cy - 16);
            ctx.quadraticCurveTo(cx - 8, cy - 22, cx - 3, cy - 26);
            ctx.moveTo(cx + 4, cy - 16);
            ctx.quadraticCurveTo(cx, cy - 22, cx + 5, cy - 26);
            ctx.stroke();
            break;
        case 10: // çapraz kayaklar
            limbO([[cx - 16, cy + 14], [cx + 16, cy - 14]], 5, "#e8433a");
            limbO([[cx - 16, cy - 14], [cx + 16, cy + 14]], 5, "#ffd23a");
            break;
        default: { // hüzünlü patates
            ell(cx, cy, 15, 18, 0.2);
            fillOut("#d9a85a", 2);
            ctx.fillStyle = OUT;
            circ(cx - 5, cy - 4, 1.8);
            ctx.fill();
            circ(cx + 5, cy - 4, 1.8);
            ctx.fill();
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, cy + 8, 5, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
            ctx.fillStyle = "#8fd3ff";
            circ(cx - 6, cy + 2, 1.8);
            ctx.fill();
        }
    }
}
// ---------- Yolcu / yaya ----------
const P_SHIRT = ["#e85d75", "#4a90d9", "#f5a623", "#7ed321", "#9b59b6", "#50c2b0", "#e67e22"];
const P_PANTS = ["#34495e", "#2c3e50", "#6d4c41", "#455a64", "#1f3a5f"];
const P_SKIN = ["#f1c27d", "#e0ac69", "#c68642", "#ffdbac"];
const P_HAIR = ["#3b2a1e", "#151515", "#a0522d", "#d9b26f", "#8a8a8a"];
/** Yerde duran (ya da yürüyen) bir yolcu; yüzü +x yönüne bakar, faceLeft ile aynalanır. */
function drawPerson(cx, footY, seed, phase, walking, faceLeft) {
    const shirt = P_SHIRT[seed % P_SHIRT.length], pants = P_PANTS[(seed >> 2) % P_PANTS.length];
    const skin = P_SKIN[(seed >> 3) % P_SKIN.length], hair = P_HAIR[(seed >> 1) % P_HAIR.length];
    const acc = (seed >> 4) % 3;
    const s = walking ? Math.sin(phase) : 0;
    ctx.save();
    ctx.translate(cx, footY);
    if (faceLeft)
        ctx.scale(-1, 1);
    // gölge
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ell(0, 0, 13, 3);
    ctx.fill();
    // bacaklar
    limbO([[-3, -25], [-3 - s * 5, -13], [-3 - s * 9, -3]], 5, pants);
    limbO([[3, -25], [3 + s * 5, -13], [3 + s * 9, -3]], 5, pants);
    ell(-1 - s * 9, -2.5, 4.5, 2.6);
    fillOut("#222", 1.5);
    ell(5 + s * 9, -2.5, 4.5, 2.6);
    fillOut("#222", 1.5);
    // arka kol
    limbO([[-2, -42], [-4 + s * 5, -32]], 4.5, shirt);
    // gövde
    rrect(-9, -47, 18, 24, 6);
    fillOut(shirt, 2.2);
    // baş
    circ(1, -55, 8);
    fillOut(skin, 2.2);
    ctx.beginPath();
    ctx.arc(0, -57, 8.3, Math.PI * 0.95, Math.PI * 2.05);
    ctx.closePath();
    fillOut(hair, 2);
    ctx.fillStyle = OUT;
    circ(5.5, -54.5, 1.3);
    ctx.fill();
    // ön kol + aksesuar
    if (acc === 0) { // telefona bakıyor
        limbO([[2, -42], [8, -36], [11, -44]], 4.5, shirt);
        rrect(9, -50, 5, 8, 1.5);
        fillOut("#30343f", 1.5);
        ctx.fillStyle = "#8fd3ff";
        ctx.fillRect(10.2, -48.8, 2.6, 5);
    }
    else if (acc === 1) { // kahve
        limbO([[2, -42], [9, -36], [12, -38]], 4.5, shirt);
        rrect(11, -45, 7, 9, 1.5);
        fillOut("#fff", 1.5);
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(11.5, -45, 6, 2.5);
    }
    else { // gazete
        limbO([[2, -42], [9, -35], [12, -40]], 4.5, shirt);
        rrect(9, -50, 12, 15, 1);
        fillOut("#f2efe6", 1.5);
        ctx.fillStyle = "#9aa";
        ctx.fillRect(11, -47, 8, 1.5);
        ctx.fillRect(11, -43, 8, 1.5);
        ctx.fillRect(11, -39, 6, 1.5);
    }
    ctx.restore();
}
// ---------- Açık hava: Ankara manzarası ----------
const SKIES = [
    { top: "#3f97e0", bot: "#c4e6f7", far: "#93a9c2", farD: "#7f96b0", win: "#b9cadb", hill: "#cdb57a", hillD: "#b39a60", near: "#7f9a4e", ground: "#8a7f6c", cloud: "rgba(255,255,255,0.85)" },
    { top: "#3a3c86", bot: "#f6a26a", far: "#6b5178", farD: "#59446a", win: "#ffcf8a", hill: "#9a6a5a", hillD: "#80564a", near: "#5a5240", ground: "#6e5f54", cloud: "rgba(255,190,160,0.7)" },
    { top: "#070d24", bot: "#1f2f5a", far: "#1b2442", farD: "#141b33", win: "#ffd678", hill: "#1d2838", hillD: "#172030", near: "#141c26", ground: "#3a3632", cloud: "rgba(120,140,180,0.25)" },
];
function hash(i) { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
function drawOutdoor(od, off) {
    const a = Math.max(0, od.x), b = Math.min(viewW, od.x + od.len);
    if (b <= a)
        return;
    const P = SKIES[g.sky];
    const horizon = groundY - 50;
    ctx.save();
    ctx.beginPath();
    ctx.rect(a, 0, b - a, viewH);
    ctx.clip();
    // Gök
    const sk = ctx.createLinearGradient(0, 0, 0, groundY);
    sk.addColorStop(0, P.top);
    sk.addColorStop(1, P.bot);
    ctx.fillStyle = sk;
    ctx.fillRect(a, 0, b - a, groundY);
    if (g.sky === 2) {
        ctx.fillStyle = "#fff";
        for (let i = 0; i < 40; i++) {
            const sx = hash(i) * viewW, sy = hash(i + 99) * (horizon - 60);
            const tw = 0.6 + 0.4 * Math.sin(g.time * 3 + i);
            ctx.fillRect(sx, sy, 1.6 * tw, 1.6 * tw);
        }
    }
    // Güneş / ay
    const sunX = viewW * 0.78;
    if (g.sky === 0) {
        ctx.fillStyle = "rgba(255,240,170,0.35)";
        circ(sunX, 70, 34);
        ctx.fill();
        ctx.fillStyle = "#fff1a8";
        circ(sunX, 70, 22);
        ctx.fill();
    }
    else if (g.sky === 1) {
        ctx.fillStyle = "rgba(255,140,80,0.35)";
        circ(sunX, horizon - 30, 52);
        ctx.fill();
        ctx.fillStyle = "#ff9a52";
        circ(sunX, horizon - 30, 36);
        ctx.fill();
    }
    else {
        ctx.fillStyle = "#f4f1dc";
        circ(sunX, 64, 16);
        ctx.fill();
        ctx.fillStyle = P.top;
        circ(sunX + 7, 59, 14);
        ctx.fill();
    }
    // Bulutlar
    ctx.fillStyle = P.cloud;
    for (let i = -1; i < viewW / 300 + 2; i++) {
        const idx = Math.floor((off * 0.04) / 300) + i;
        const cx = i * 300 - ((off * 0.04) % 300) + hash(idx) * 120;
        const cy = 40 + hash(idx + 7) * 70;
        if (hash(idx + 3) < 0.35)
            continue;
        ell(cx, cy, 34, 11);
        ctx.fill();
        ell(cx + 20, cy - 8, 22, 12);
        ctx.fill();
        ell(cx - 18, cy - 5, 18, 9);
        ctx.fill();
    }
    // Uzak şehir: apartmanlar + simge yapılar (Atakule, Kocatepe, Anıtkabir, Kale)
    const TILE = 1500, fo = off * 0.12;
    for (let t = Math.floor((fo + a) / TILE) - 1; t <= Math.floor((fo + b) / TILE) + 1; t++) {
        const base = t * TILE - fo;
        for (let k = 0; k < 24; k++) {
            const bx = base + k * 62 + hash(t * 31 + k) * 20;
            if (bx > b + 80 || bx < a - 80)
                continue;
            const bh = 40 + hash(t * 17 + k * 3) * 70, bw = 34 + hash(k + t * 5) * 26;
            ctx.fillStyle = k % 2 ? P.far : P.farD;
            ctx.fillRect(bx, horizon - bh, bw, bh + 10);
            ctx.fillStyle = P.win;
            for (let wy = horizon - bh + 8; wy < horizon - 6; wy += 12)
                for (let wx = bx + 5; wx < bx + bw - 6; wx += 10) {
                    if (g.sky !== 2 || hash(wx * 0.7 + wy) > 0.45)
                        ctx.fillRect(wx, wy, 4, 5);
                }
        }
        drawLandmark(0, base + 220, horizon, P);
        drawLandmark(1, base + 640, horizon, P);
        drawLandmark(2, base + 1000, horizon, P);
        drawLandmark(3, base + 1330, horizon, P);
    }
    // Bozkır tepeleri
    const ho = off * 0.25;
    ctx.fillStyle = P.hill;
    ctx.beginPath();
    ctx.moveTo(a, groundY);
    for (let x = a; x <= b + 10; x += 10) {
        const w = x + ho;
        ctx.lineTo(x, horizon + 18 - 22 * Math.sin(w * 0.006) - 12 * Math.sin(w * 0.017 + 1));
    }
    ctx.lineTo(b + 10, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = P.hillD;
    ctx.fillRect(a, groundY - 26, b - a, 26);
    // Yakın: kavaklar, gecekondu çatıları
    const no = off * 0.5, NG = 110;
    for (let i = Math.floor((no + a) / NG) - 1; i <= Math.floor((no + b) / NG) + 1; i++) {
        const x = i * NG - no + hash(i) * 40;
        const r = hash(i * 7 + 1);
        if (r < 0.5) { // kavak
            const h = 70 + hash(i + 50) * 40;
            ctx.fillStyle = g.sky === 2 ? "#2a2018" : "#6b4a2a";
            ctx.fillRect(x - 2, groundY - 24, 4, 14);
            ctx.fillStyle = P.near;
            ctx.beginPath();
            ctx.ellipse(x, groundY - 24 - h / 2, 10, h / 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        else if (r < 0.72) { // küçük ev
            ctx.fillStyle = g.sky === 2 ? "#3a3244" : "#e8d2b0";
            ctx.fillRect(x - 18, groundY - 52, 36, 30);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x - 18, groundY - 52, 36, 30);
            ctx.fillStyle = g.sky === 2 ? "#4a2a2a" : "#c0563a";
            ctx.beginPath();
            ctx.moveTo(x - 23, groundY - 52);
            ctx.lineTo(x, groundY - 68);
            ctx.lineTo(x + 23, groundY - 52);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = g.sky === 2 ? "#ffd678" : "#7aa7c7";
            ctx.fillRect(x - 10, groundY - 44, 8, 8);
            ctx.fillRect(x + 3, groundY - 44, 8, 8);
        }
    }
    // Ray kenarı: çit
    ctx.fillStyle = g.sky === 2 ? "#3a3a40" : "#8d949c";
    ctx.fillRect(a, groundY - 18, b - a, 2);
    const fs = 24, fof = off % fs;
    for (let x = a - fof; x < b; x += fs)
        ctx.fillRect(x, groundY - 20, 2, 20);
    // Katener direkleri ve tel (trenin elektriği)
    const wireY = groundY - 200, MS = 320, mo = off % MS;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = -mo - MS; x < viewW + MS; x += MS) {
        ctx.moveTo(x, wireY);
        ctx.quadraticCurveTo(x + MS / 2, wireY + 10, x + MS, wireY);
    }
    ctx.stroke();
    for (let x = -mo; x < viewW + MS; x += MS) {
        if (x < a - 20 || x > b + 20)
            continue;
        ctx.fillStyle = "#6f7780";
        ctx.fillRect(x - 3, wireY - 16, 6, groundY - wireY + 16);
        ctx.fillRect(x - 3, wireY - 16, 26, 4);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x - 3, wireY - 16, 6, groundY - wireY + 16);
    }
    // Zemin: balast + çimen
    ctx.fillStyle = P.ground;
    ctx.fillRect(a, groundY, b - a, viewH - groundY);
    ctx.fillStyle = g.sky === 2 ? "#26301f" : "#6f8f45";
    ctx.fillRect(a, groundY + 22, b - a, viewH - groundY);
    ctx.restore();
    // Tünel ağızları (beton portal)
    for (const [px, side] of [[od.x, 1], [od.x + od.len, -1]]) {
        if (px < -60 || px > viewW + 60)
            continue;
        const wallTop = groundY - 230;
        const pw = 26;
        const x0 = side > 0 ? px - pw : px;
        // tünel tarafındaki toprak tepe
        ctx.fillStyle = g.sky === 2 ? "#1c2430" : "#a98d5a";
        ctx.beginPath();
        if (side > 0) {
            ctx.moveTo(px - 200, 0);
            ctx.lineTo(px, 0);
            ctx.lineTo(px, wallTop - 20);
            ctx.quadraticCurveTo(px - 60, wallTop - 70, px - 200, wallTop - 60);
        }
        else {
            ctx.moveTo(px + 200, 0);
            ctx.lineTo(px, 0);
            ctx.lineTo(px, wallTop - 20);
            ctx.quadraticCurveTo(px + 60, wallTop - 70, px + 200, wallTop - 60);
        }
        ctx.closePath();
        ctx.fill();
        rrect(x0, wallTop - 26, pw, groundY - wallTop + 26, 3);
        fillOut("#a9a49b", 2.5);
        rrect(side > 0 ? px - 120 : px, wallTop - 34, 120, 14, 3);
        fillOut("#b9b4ab", 2.5);
        ctx.fillStyle = "#1d3f80";
        rrect((side > 0 ? px - 120 : px) + 40, wallTop - 32, 40, 10, 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        font(7, "900");
        ctx.fillText("METRO", (side > 0 ? px - 120 : px) + 60, wallTop - 26.5);
    }
}
function drawLandmark(kind, x, hz, P) {
    if (x < -200 || x > viewW + 200)
        return;
    const c = P.farD;
    ctx.fillStyle = c;
    if (kind === 0) { // Atakule
        ctx.fillRect(x - 6, hz - 150, 12, 150);
        ctx.beginPath();
        ctx.ellipse(x, hz - 150, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x, hz - 162, 18, 9, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - 1, hz - 190, 2, 30);
        ctx.fillStyle = P.win;
        ctx.fillRect(x - 20, hz - 152, 40, 3);
        if (g.sky === 2 && Math.floor(g.time * 2) % 2 === 0) {
            ctx.fillStyle = "#ff4b3a";
            circ(x, hz - 190, 2.5);
            ctx.fill();
        }
    }
    else if (kind === 1) { // Kocatepe Camii
        ctx.fillRect(x - 50, hz - 40, 100, 40);
        ctx.beginPath();
        ctx.arc(x, hz - 40, 34, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - 34, hz - 40, 14, Math.PI, 0);
        ctx.arc(x + 34, hz - 40, 14, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x - 1, hz - 84, 2, 10);
        for (const mx of [-62, -48, 48, 62]) {
            ctx.fillRect(x + mx - 3, hz - 128, 6, 128);
            ctx.beginPath();
            ctx.moveTo(x + mx - 3, hz - 128);
            ctx.lineTo(x + mx, hz - 146);
            ctx.lineTo(x + mx + 3, hz - 128);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(x + mx - 5, hz - 100, 10, 3);
        }
    }
    else if (kind === 2) { // Anıtkabir
        ctx.beginPath();
        ctx.moveTo(x - 110, hz);
        ctx.quadraticCurveTo(x, hz - 40, x + 110, hz);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x - 60, hz - 62, 120, 30);
        ctx.fillRect(x - 66, hz - 68, 132, 8);
        ctx.fillStyle = P.win;
        for (let i = 0; i < 9; i++)
            ctx.fillRect(x - 54 + i * 13, hz - 58, 4, 24);
    }
    else { // Ankara Kalesi
        ctx.beginPath();
        ctx.moveTo(x - 120, hz);
        ctx.quadraticCurveTo(x - 20, hz - 70, x + 120, hz);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x - 50, hz - 72, 100, 20);
        for (let i = 0; i < 7; i++)
            ctx.fillRect(x - 50 + i * 16, hz - 80, 8, 8);
        ctx.fillRect(x - 60, hz - 92, 18, 40);
        ctx.fillRect(x + 40, hz - 88, 18, 36);
        ctx.fillStyle = "#d8423a";
        ctx.fillRect(x - 52, hz - 112, 14, 9); // bayrak
        ctx.fillStyle = c;
        ctx.fillRect(x - 53, hz - 112, 2, 20);
    }
}
/** Tavandan inen patlak su borusu: çatlaktan iki yana su fışkırır, yerde birikinti */
function drawWaterPipe(o) {
    const wallTop = groundY - 230, bottom = groundY - o.h, cx = o.x + o.w / 2;
    // birikinti
    ctx.fillStyle = "rgba(120, 185, 245, 0.45)";
    ell(cx, groundY + 3, 44, 5);
    ctx.fill();
    ctx.fillStyle = "rgba(220, 240, 255, 0.5)";
    ell(cx - 10, groundY + 2, 14, 1.5);
    ctx.fill();
    // damlalar
    ctx.fillStyle = "#8fd3ff";
    for (let i = 0; i < 3; i++) {
        const t = (g.time * 1.8 + i / 3) % 1;
        ell(cx + (i - 1) * 6, bottom + t * (groundY - bottom), 1.8, 3);
        ctx.fill();
    }
    // boru
    rrect(cx - 9, wallTop - 4, 18, bottom - wallTop + 4, 3);
    fillOut("#4f7fa8", 2.5);
    ctx.fillStyle = "#6f9fc8";
    ctx.fillRect(cx - 5, wallTop, 3, bottom - wallTop - 4);
    for (const y of [wallTop + 40, bottom - 60]) {
        rrect(cx - 12, y, 24, 7, 2);
        fillOut("#8a96a3", 2);
    }
    rrect(cx - 12, bottom - 8, 24, 10, 3);
    fillOut("#3d6a91", 2.5);
    // çatlak + fışkıran su (iki yana yay çizer)
    const cy = bottom - 30;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 6);
    ctx.lineTo(cx - 3, cy);
    ctx.lineTo(cx - 7, cy + 4);
    ctx.lineTo(cx + 2, cy + 8);
    ctx.stroke();
    ctx.lineCap = "round";
    for (let i = 0; i < 7; i++) {
        const side = i % 2 ? 1 : -1, w = Math.sin(g.time * 22 + i * 2.1);
        const len = 22 + (i % 3) * 7 + w * 3;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(255,255,255,0.9)" : "rgba(140, 205, 255, 0.85)";
        ctx.lineWidth = 3 - (i % 3) * 0.6;
        ctx.beginPath();
        ctx.moveTo(cx + side * 4, cy);
        ctx.quadraticCurveTo(cx + side * len * 0.6, cy - 16 - (i % 3) * 6 + w * 2, cx + side * len, cy + 6 + (i % 2) * 8);
        ctx.stroke();
    }
    ctx.fillStyle = "#cfeaff";
    for (let i = 0; i < 6; i++) {
        const t = (g.time * 3 + i / 6) % 1;
        circ(cx + (i % 2 ? 1 : -1) * (14 + t * 18), cy + t * t * 30 - 6, 1.6);
        ctx.fill();
    }
}
/** Paris'in arkadan yuvarladığı küçük patates */
function drawRollingPotato(o) {
    const cx = o.x + o.w / 2, cy = groundY - o.h / 2;
    ctx.fillStyle = "rgba(210,200,180,0.5)";
    for (let i = 0; i < 3; i++) {
        circ(cx - 14 - i * 9, groundY - 3 - i * 2, 3 + i);
        ctx.fill();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(g.time * 16);
    ell(0, 0, 10.5, 8.5, 0.3);
    fillOut("#d9a85a", 2.2);
    ctx.fillStyle = "#9a6a30";
    ell(-4, -3, 1.8, 1.3);
    ctx.fill();
    ell(4, 2, 2, 1.4);
    ctx.fill();
    ell(-1, 5, 1.5, 1);
    ctx.fill();
    ctx.restore();
    // küçük kızgın yüz dönmez, hep öne bakar
    ctx.fillStyle = OUT;
    circ(cx + 3, cy - 2, 1.3);
    ctx.fill();
    circ(cx + 7, cy - 2, 1.3);
    ctx.fill();
}
/** Açık hava engelleri: güvercin sürüsü (7) ve sarkan katener teli (8); 1 ve 2 açık havada koni ve bozkır otu olur */
function drawOutdoorObstacle(o) {
    const x = o.x, base = groundY;
    if (o.kind === 9) {
        drawWaterPipe(o);
        return true;
    }
    if (o.kind === 10) {
        drawRollingPotato(o);
        return true;
    }
    if (o.kind === 7) {
        const bottom = base - o.h;
        // Kolay fark edilsin: büyük, açık renkli, kalın dış hatlı güvercinler
        for (let i = 0; i < 8; i++) {
            const px = x + 10 + hash(o.seed + i) * (o.w - 20);
            const py = bottom - 12 - hash(o.seed + i * 3 + 1) * 140;
            const flap = Math.sin(g.time * 18 + i * 1.7);
            ctx.save();
            ctx.translate(px, py);
            ctx.scale(1.4, 1.4);
            ctx.beginPath();
            ctx.moveTo(7, -1);
            ctx.lineTo(14, -4);
            ctx.lineTo(14, 3);
            ctx.closePath();
            fillOut("#9aa6bd", 1.8); // kuyruk
            ell(0, 0, 9, 5.5);
            fillOut("#f4f6fb", 2.2);
            ell(-5, -1, 3.6, 3.2);
            ctx.fillStyle = "#6cc79a";
            ctx.fill(); // boyun parlaklığı
            circ(-8, -4, 4.2);
            fillOut("#d6dcea", 2);
            ctx.beginPath();
            ctx.moveTo(-12, -4.5);
            ctx.lineTo(-15.5, -3.2);
            ctx.lineTo(-12, -2.4);
            ctx.closePath();
            fillOut("#ff9a2a", 1.2);
            ctx.fillStyle = "#fff";
            circ(-9, -5, 1.6);
            ctx.fill();
            ctx.fillStyle = OUT;
            circ(-9.3, -5, 0.9);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-3, -2);
            ctx.quadraticCurveTo(2, -4 - 12 * flap, 9, -4 - 6 * flap);
            ctx.lineTo(6, 0);
            ctx.closePath();
            fillOut("#ffffff", 2);
            ctx.strokeStyle = "#ff7a2a";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-1, 5);
            ctx.lineTo(-2, 8);
            ctx.moveTo(2, 5);
            ctx.lineTo(1, 8);
            ctx.stroke();
            ctx.restore();
        }
        return true;
    }
    if (o.kind === 8) {
        const bottom = base - o.h, wireY = base - 200, cx = x + o.w / 2;
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 6, wireY);
        ctx.quadraticCurveTo(cx - 14, (wireY + bottom) / 2, cx, bottom - 30);
        ctx.stroke();
        ctx.strokeStyle = "#555b66";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        rrect(x, bottom - 30, o.w, 30, 4);
        fillOut("#ffd23a", 2.5);
        ctx.fillStyle = OUT;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText("TEHLİKE", o.w - 6, 10, "900");
        ctx.fillText("TEHLİKE", cx, bottom - 20);
        fitText("EĞİL!", o.w - 6, 11, "900");
        ctx.fillText("EĞİL!", cx, bottom - 8);
        if (Math.floor(g.time * 12 + x) % 3 !== 0) {
            ctx.strokeStyle = "#ffe15a";
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const an = i * 1.3 + g.time * 9;
                ctx.moveTo(cx, bottom - 30);
                ctx.lineTo(cx + Math.cos(an) * 10, bottom - 30 + Math.sin(an) * 10);
            }
            ctx.stroke();
        }
        return true;
    }
    if (!o.out)
        return false;
    if (o.kind === 1) { // trafik konisi
        ctx.beginPath();
        ctx.moveTo(x + 12, base - 48);
        ctx.lineTo(x + 22, base - 4);
        ctx.lineTo(x + 2, base - 4);
        ctx.closePath();
        ctx.lineJoin = "round";
        fillOut("#ff7a2a", 2.5);
        ctx.fillStyle = "#fff";
        ctx.fillRect(x + 7, base - 32, 10, 5);
        ctx.fillRect(x + 5, base - 18, 14, 5);
        rrect(x - 2, base - 6, 28, 6, 2);
        fillOut("#e2611a", 2);
        return true;
    }
    if (o.kind === 2) { // yuvarlanan bozkır otu
        const r = 18;
        ctx.save();
        ctx.translate(x + 15, base - r);
        ctx.rotate(-g.time * 6);
        circ(0, 0, r);
        ctx.fillStyle = "rgba(160,120,60,0.35)";
        ctx.fill();
        ctx.strokeStyle = "#8a6a3a";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 9; i++) {
            const an = i * 0.7;
            ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r);
            ctx.quadraticCurveTo(0, 0, Math.cos(an + 2.3) * r, Math.sin(an + 2.3) * r);
        }
        ctx.stroke();
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 1.5;
        circ(0, 0, r);
        ctx.stroke();
        ctx.restore();
        return true;
    }
    return false;
}
// ---------- İstasyon ----------
function drawStation(st) {
    const x0 = st.x, x1 = st.x + st.len;
    if (x1 < 0 || x0 > viewW)
        return;
    const wallTop = groundY - 230;
    const a = Math.max(0, x0), b = Math.min(viewW, x1);
    const durak = DURAKLAR[st.idx];
    const renk = hatRengi(durak.hat);
    // Fayans duvar
    ctx.fillStyle = "#e9e3d3";
    ctx.fillRect(a, wallTop, b - a, groundY - wallTop);
    ctx.strokeStyle = "rgba(0,0,0,0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = wallTop + 20; y < groundY; y += 20) {
        ctx.moveTo(a, y);
        ctx.lineTo(b, y);
    }
    const tStart = x0 + Math.ceil((a - x0) / 24) * 24;
    for (let x = tStart; x < b; x += 24) {
        ctx.moveTo(x, wallTop);
        ctx.lineTo(x, groundY);
    }
    ctx.stroke();
    // Hat renginde şerit
    ctx.fillStyle = renk;
    ctx.fillRect(a, wallTop + 70, b - a, 12);
    // Tavan ışıkları
    ctx.fillStyle = "#fffbe8";
    for (let x = x0 + 60; x < x1 - 40; x += 160)
        if (x > -80 && x < viewW)
            ctx.fillRect(x, wallTop + 6, 80, 6);
    // Reklam afişleri (sütunlarla tabelaların arasında)
    let k = 0;
    for (let x = x0 + 340; x < x1 - 150; x += 400, k++) {
        if (x > viewW || x + 120 < 0)
            continue;
        drawPoster(x, groundY - 200, 112, 92, st.idx * 3 + k);
    }
    // Sütunlar
    ctx.fillStyle = "#b9b2a1";
    for (let x = x0 + 300; x < x1 - 100; x += 400)
        if (x > -40 && x < viewW)
            ctx.fillRect(x, wallTop, 22, groundY - wallTop);
    // Durak tabelaları
    for (let x = x0 + 90; x < x1 - 200; x += 400) {
        if (x > viewW || x + 190 < 0)
            continue;
        const sy = groundY - 150;
        ctx.fillStyle = "#1d3f80";
        rrect(x, sy, 190, 40, 6);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = renk;
        rrect(x + 6, sy + 8, 34, 24, 5);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText(durak.hat, 30, 11, "900");
        ctx.fillText(durak.hat, x + 23, sy + 21);
        fitText(durak.ad, 140, 17);
        ctx.fillText(durak.ad, x + 116, sy + 21);
    }
    // Peron zemini + sarı güvenlik çizgisi
    ctx.fillStyle = "#b8b1a2";
    ctx.fillRect(a, groundY, b - a, 18);
    ctx.fillStyle = "#f2c230";
    ctx.fillRect(a, groundY + 3, b - a, 4);
    // Bekleyen yolcular (duvar dibinde, koşu çizgisinin biraz arkasında)
    k = 0;
    for (let x = x0 + 230; x < x1 - 80; x += 330, k++) {
        if (x < -30 || x > viewW + 30)
            continue;
        drawPerson(x, groundY - 4, st.idx * 13 + k * 7 + 3, 0, false, k % 2 === 1);
    }
    // Tünel ağızları
    ctx.fillStyle = "#0b0d12";
    if (x0 > -30 && x0 < viewW + 30)
        ctx.fillRect(x0 - 14, wallTop, 14, groundY - wallTop);
    if (x1 > -30 && x1 < viewW + 30)
        ctx.fillRect(x1, wallTop, 14, groundY - wallTop);
}
// ---------- Engeller ----------
function drawObstacle(o) {
    const x = o.x, base = groundY;
    ctx.globalAlpha = o.hit ? 0.45 : 1;
    if (g.level === 2 && drawSnowObstacle(o)) {
        ctx.globalAlpha = 1;
        return;
    }
    if (g.level === 3 && drawTeaObstacle(o)) {
        ctx.globalAlpha = 1;
        return;
    }
    if (g.level >= 4 && [drawIstanbulObstacle, drawKapadokyaObstacle, drawGuneydoguObstacle, drawAnkaraObstacle][g.level - 4](o)) {
        ctx.globalAlpha = 1;
        return;
    }
    if (drawOutdoorObstacle(o)) {
        ctx.globalAlpha = 1;
        return;
    }
    if (o.kind === 0 || o.kind === 3) {
        const count = o.kind === 3 ? 2 : 1;
        for (let i = 0; i < count; i++) {
            const bx = x + i * 36;
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(bx + 11, base - 30);
            ctx.lineTo(bx + 11, base - 37);
            ctx.lineTo(bx + 23, base - 37);
            ctx.lineTo(bx + 23, base - 30);
            ctx.stroke();
            ctx.strokeStyle = "#555";
            ctx.lineWidth = 2;
            ctx.stroke();
            rrect(bx, base - 30, 34, 30, 5);
            fillOut(i === 0 ? "#c0392b" : "#8e44ad", 2.5);
            ctx.fillStyle = "rgba(0,0,0,0.25)";
            ctx.fillRect(bx + 10, base - 29, 3, 28);
            ctx.fillRect(bx + 21, base - 29, 3, 28);
        }
    }
    else if (o.kind === 1) {
        // Turnike
        ctx.fillStyle = "#95a5a6";
        rrect(x - 15, base - 29, 16, 6, 2);
        fillOut("#95a5a6", 2);
        rrect(x, base - 48, 24, 48, 4);
        fillOut("#7f8c8d", 2.5);
        ctx.fillStyle = "#bdc3c7";
        ctx.fillRect(x + 4, base - 44, 16, 8);
        ctx.fillStyle = "#e74c3c";
        circ(x + 12, base - 40, 3);
        ctx.fill();
    }
    else if (o.kind === 2) {
        // Islak zemin levhası
        ctx.beginPath();
        ctx.moveTo(x + 15, base - 40);
        ctx.lineTo(x + 30, base);
        ctx.lineTo(x, base);
        ctx.closePath();
        ctx.lineJoin = "round";
        fillOut("#f1c40f", 2.5);
        ctx.fillStyle = OUT;
        ctx.fillRect(x + 13.5, base - 27, 3, 13);
        ctx.fillRect(x + 13.5, base - 11, 3, 3);
    }
    else if (o.kind === 4) {
        // Tavandan sarkan "ALÇAK GEÇİT" tabelası
        const wallTop = groundY - 230;
        const bottom = base - o.h;
        const sy = bottom - 36;
        const sw = Math.sin(g.time * 3 + x * 0.01) * 1.5;
        ctx.strokeStyle = "#555b66";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 10, wallTop);
        ctx.lineTo(x + 10 + sw, sy);
        ctx.moveTo(x + o.w - 10, wallTop);
        ctx.lineTo(x + o.w - 10 + sw, sy);
        ctx.stroke();
        ctx.save();
        ctx.translate(sw, 0);
        rrect(x, sy, o.w, 36, 4);
        fillOut("#ffd23a", 2.5);
        // alt şerit: sarı-siyah çapraz
        ctx.save();
        rrect(x, sy, o.w, 36, 4);
        ctx.clip();
        ctx.fillStyle = OUT;
        for (let i = -2; i < o.w / 10 + 2; i++) {
            ctx.beginPath();
            ctx.moveTo(x + i * 10, bottom);
            ctx.lineTo(x + i * 10 + 5, bottom);
            ctx.lineTo(x + i * 10 + 13, bottom - 10);
            ctx.lineTo(x + i * 10 + 8, bottom - 10);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        rrect(x, sy, o.w, 36, 4);
        ctx.stroke();
        ctx.fillStyle = OUT;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText("EĞİL!", o.w - 8, 14, "900");
        ctx.fillText("EĞİL!", x + o.w / 2, sy + 13);
        ctx.restore();
    }
    else if (o.kind === 5) {
        // Kopup sarkan havalandırma borusu + kıvılcımlı kablo
        const wallTop = groundY - 230;
        const bottom = base - o.h;
        rrect(x + 8, wallTop - 4, 26, bottom - 26 - wallTop + 4, 3);
        fillOut("#9aa5b1", 2.5);
        ctx.fillStyle = "#7d8894";
        for (let y = wallTop + 18; y < bottom - 30; y += 22)
            ctx.fillRect(x + 9, y, 24, 3);
        rrect(x, bottom - 28, o.w, 28, 4);
        fillOut("#b5bfca", 2.5);
        ctx.strokeStyle = "#5d6773";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 1; i < 5; i++) {
            ctx.moveTo(x + 6, bottom - 28 + i * 5.5);
            ctx.lineTo(x + o.w - 6, bottom - 28 + i * 5.5);
        }
        ctx.stroke();
        // kablo
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + o.w - 4, bottom - 14);
        ctx.quadraticCurveTo(x + o.w + 10, bottom, x + o.w + 4, bottom + 6);
        ctx.stroke();
        if (Math.floor(g.time * 12 + x) % 3 === 0) {
            ctx.strokeStyle = "#ffe15a";
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 4; i++) {
                const an = i * 1.6 + g.time * 7;
                ctx.moveTo(x + o.w + 4, bottom + 6);
                ctx.lineTo(x + o.w + 4 + Math.cos(an) * 8, bottom + 6 + Math.sin(an) * 8);
            }
            ctx.stroke();
        }
    }
    else {
        // Karşıdan gelen yaya
        drawPerson(x + o.w / 2, base, o.seed, g.time * 9 + o.seed, true, true);
    }
    ctx.globalAlpha = 1;
}
// ---------- Çerez ----------
const CHIPS = [[-5, -4], [4, -6], [6, 3], [-3, 5], [0, 0]];
function drawCookie(x, y, spin) {
    const r = 11;
    const sx = 0.75 + 0.25 * Math.abs(Math.cos(spin));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, 1);
    ctx.fillStyle = "rgba(255, 200, 100, 0.18)";
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d99a4e";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a8692c";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#4a2a14";
    for (const [cx, cy] of CHIPS) {
        ctx.beginPath();
        ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
// ---------- Karşıdan gelen metro treni ----------
/** door: -1 normal tren; 0–1 perondaki son metro (1 = kapılar açık, camlar şeffaf) */
function drawTrain(tr, door = -1) {
    const top = groundY - TRAIN_ROOF, bot = groundY - 10;
    const hgt = bot - top;
    // Farların önüne düşen ışık
    if (tr.x > -40 && tr.x < viewW + 200) {
        ctx.fillStyle = "rgba(255, 236, 150, 0.16)";
        ctx.beginPath();
        ctx.moveTo(tr.x + 4, bot - 30);
        ctx.lineTo(tr.x - 260, bot - 70);
        ctx.lineTo(tr.x - 260, groundY + 4);
        ctx.lineTo(tr.x + 4, bot - 12);
        ctx.closePath();
        ctx.fill();
    }
    for (let c = 0; c < tr.cars; c++) {
        const cx0 = tr.x + c * (CAR_LEN + 10);
        if (cx0 > viewW + 20 || cx0 + CAR_LEN < -20)
            continue;
        // vagonlar arası körük
        if (c > 0) {
            ctx.fillStyle = "#333842";
            ctx.fillRect(cx0 - 12, top + 14, 14, hgt - 24);
        }
        // boji + tekerlekler
        for (const bx of [cx0 + 40, cx0 + CAR_LEN - 90]) {
            rrect(bx, bot - 4, 50, 10, 3);
            fillOut("#30343f", 2);
            circ(bx + 12, groundY - 4, 6);
            fillOut("#555b66", 2);
            circ(bx + 38, groundY - 4, 6);
            fillOut("#555b66", 2);
        }
        // gövde (ön vagonun burnu yuvarlak)
        ctx.beginPath();
        if (c === 0) {
            ctx.moveTo(cx0 + 34, top);
            ctx.lineTo(cx0 + CAR_LEN - 6, top);
            ctx.quadraticCurveTo(cx0 + CAR_LEN, top, cx0 + CAR_LEN, top + 6);
            ctx.lineTo(cx0 + CAR_LEN, bot);
            ctx.lineTo(cx0 + 4, bot);
            ctx.quadraticCurveTo(cx0, bot, cx0, bot - 6);
            ctx.lineTo(cx0 + 4, top + 34);
            ctx.quadraticCurveTo(cx0 + 10, top, cx0 + 34, top);
            ctx.closePath();
        }
        else {
            rrect(cx0, top, CAR_LEN, hgt, 6);
        }
        fillOut("#e3e8ee", 3);
        // çatı
        ctx.fillStyle = "#b9c2cc";
        ctx.fillRect(cx0 + (c === 0 ? 30 : 6), top + 2, CAR_LEN - (c === 0 ? 36 : 12), 5);
        rrect(cx0 + CAR_LEN / 2 - 30, top - 7, 60, 8, 2);
        fillOut("#aab3bd", 2);
        // hat rengi şeridi
        ctx.fillStyle = tr.color;
        ctx.fillRect(cx0 + (c === 0 ? 6 : 3), top + 52, CAR_LEN - (c === 0 ? 9 : 6), 9);
        // pencereler ve kapılar
        for (let i = 0; i < 4; i++) {
            const wx = cx0 + (c === 0 ? 58 : 22) + i * 62;
            if (wx + 44 > cx0 + CAR_LEN - 8)
                break;
            if (i % 2 === 1 && door >= 0) {
                // içi aydınlık kapı boşluğu, kanatlar yana kayar
                rrect(wx - 2, top + 10, 34, hgt - 14, 3);
                fillOut("#f3e6b8", 2);
                const sl = 14 * door;
                ctx.save();
                rrect(wx - 2, top + 10, 34, hgt - 14, 3);
                ctx.clip();
                for (const px of [wx - 2 - sl, wx + 15 + sl]) {
                    rrect(px, top + 10, 17, hgt - 14, 2);
                    fillOut("rgba(208,215,223,0.97)", 2);
                    rrect(px + 4, top + 16, 9, 26, 2);
                    fillOut("rgba(45,75,110,0.45)", 1.5);
                }
                ctx.restore();
            }
            else if (i % 2 === 1) {
                rrect(wx - 2, top + 10, 34, hgt - 14, 3);
                fillOut("#d0d7df", 2);
                rrect(wx + 3, top + 16, 10, 26, 2);
                fillOut("#2d4b6e", 1.5);
                rrect(wx + 17, top + 16, 10, 26, 2);
                fillOut("#2d4b6e", 1.5);
            }
            else {
                rrect(wx, top + 14, 44, 28, 5);
                fillOut("#2d4b6e", 2);
                ctx.strokeStyle = "rgba(255,255,255,0.35)";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(wx + 8, top + 36);
                ctx.lineTo(wx + 20, top + 20);
                ctx.stroke();
            }
        }
        if (c === 0) {
            // ön cam + hedef göstergesi + farlar
            ctx.beginPath();
            ctx.moveTo(cx0 + 10, top + 34);
            ctx.quadraticCurveTo(cx0 + 16, top + 10, cx0 + 38, top + 9);
            ctx.lineTo(cx0 + 44, top + 9);
            ctx.lineTo(cx0 + 44, top + 42);
            ctx.lineTo(cx0 + 9, top + 42);
            ctx.closePath();
            fillOut("#1e3550", 2);
            rrect(cx0 + 22, top + 2, 40, 9, 2);
            fillOut("#14161c", 1.5);
            ctx.fillStyle = "#ffb347";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("METRO", 36, 7, "900");
            ctx.fillText("METRO", cx0 + 42, top + 7);
            const on = Math.floor(g.time * 10) % 2 === 0;
            circ(cx0 + 10, bot - 20, 5);
            fillOut(on ? "#fff7c2" : "#ffd23a", 2);
            circ(cx0 + 24, bot - 20, 5);
            fillOut(on ? "#ffd23a" : "#fff7c2", 2);
            rrect(cx0 + 2, bot - 10, 30, 8, 2);
            fillOut("#30343f", 2);
        }
    }
}
// ---------- Koşucu: koca kafalı, perçemli, kocaman burunlu karikatür kahraman ----------
const SKIN = "#f6c48e", SKIN_D = "#e9a56f", SHIRT = "#ffc533", SHIRT_D = "#e0a414", STRIPE = "#e8433a";
const PANTS = "#2f5fa8", PANTS_B = "#244a85", HAIR = "#3a2416";
function legPts(x, hipY, footY, swing) {
    const len = (footY - hipY) / 2;
    const kx = x + Math.sin(swing * 0.8) * len, ky = hipY + Math.cos(swing * 0.8) * len;
    const fx = kx + Math.sin(swing * 0.8 - 0.5 - Math.max(0, -swing) * 0.6) * len;
    const fy = Math.min(footY, ky + Math.cos(swing * 0.8 - 0.5) * len);
    return [[x, hipY], [kx, ky], [fx, fy]];
}
/** İnce bacak + kocaman spor ayakkabı */
function drawLeg(x, hipY, footY, swing, color) {
    const p = legPts(x, hipY, footY, swing);
    limbO([p[0], p[1]], 7, color);
    limbO([p[1], p[2]], 4.5, "#fff"); // çorap
    const [fx, fy] = p[2];
    ctx.beginPath();
    ctx.moveTo(fx - 5, fy - 4);
    ctx.quadraticCurveTo(fx - 4, fy - 9, fx + 3, fy - 7.5);
    ctx.quadraticCurveTo(fx + 13, fy - 5, fx + 12, fy + 0.5);
    ctx.lineTo(fx - 6, fy + 0.5);
    ctx.closePath();
    fillOut("#e8433a", 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(fx - 5.5, fy - 1.6, 17, 2.2); // taban
    ctx.fillStyle = "#fff";
    circ(fx + 3, fy - 5, 1.3);
    ctx.fill(); // bağcık
}
/** Kol: uzun, ince; ucunda iri, yuvarlak el */
function drawArm(x, y, swing, sleeve) {
    const len = 10.5;
    const ex = x + Math.sin(swing) * len, ey = y + Math.cos(swing) * len;
    const hx = ex + Math.sin(swing + 1.2) * len, hy = ey + Math.cos(swing + 1.2) * len;
    limbO([[x, y], [ex, ey], [hx, hy]], 4, SKIN);
    ell(x + (ex - x) * 0.35, y + (ey - y) * 0.35, 5, 4.5, swing);
    fillOut(sleeve, 2); // kısa kol
    circ(hx, hy, 3.8);
    fillOut(SKIN, 1.8);
}
let hideBag = false; // (eskiden sırt çantası; artık kullanılmıyor, uyumluluk için duruyor)
function drawShirt(x, top, bot) {
    // armut gövde: omuzlar dar, karın hafif yuvarlak
    ctx.beginPath();
    ctx.moveTo(x - 6, top);
    ctx.lineTo(x + 6, top);
    ctx.quadraticCurveTo(x + 13, (top + bot) / 2, x + 9, bot);
    ctx.lineTo(x - 8, bot);
    ctx.quadraticCurveTo(x - 12, (top + bot) / 2, x - 6, top);
    ctx.closePath();
    fillOut(SHIRT, 2.5);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = STRIPE;
    ctx.fillRect(x - 14, top + 8, 30, 3.2);
    ctx.fillRect(x - 14, top + 15, 30, 3.2);
    ctx.fillStyle = SHIRT_D;
    ctx.fillRect(x - 14, bot - 3, 30, 3);
    ctx.restore();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 6, top);
    ctx.lineTo(x + 6, top);
    ctx.quadraticCurveTo(x + 13, (top + bot) / 2, x + 9, bot);
    ctx.lineTo(x - 8, bot);
    ctx.quadraticCurveTo(x - 12, (top + bot) / 2, x - 6, top);
    ctx.closePath();
    ctx.stroke();
}
function drawRunnerBody(x, footY, phase, pose, danger) {
    const hipY = footY - 24, shY = footY - 44, headY = footY - 60;
    const s = pose === "run" ? Math.sin(phase) : 0;
    const bob = pose === "run" ? Math.abs(Math.cos(phase)) * 1.5 : 0;
    const legB = pose === "run" ? -s : pose === "air" ? -0.6 : 0.5;
    const legF = pose === "run" ? s : pose === "air" ? 0.9 : -0.15;
    const armB = pose === "run" ? s * 1.1 : pose === "air" ? -2.2 : -2.6;
    const armF = pose === "run" ? -s * 1.1 : pose === "air" ? 2.4 : 0.9;
    drawLeg(x, hipY, footY, legB, PANTS_B);
    drawArm(x - 2, shY + 3 - bob, armB, SHIRT_D);
    // şort
    rrect(x - 8, hipY - 5, 18, 9, 3);
    fillOut(PANTS, 2);
    drawShirt(x + 1, shY - bob, hipY - 2);
    if (g.level === 2) { // rüzgârda dalgalanan atkı
        const fl = Math.sin(g.time * 14) * 3;
        rrect(x - 7, shY - 3 - bob, 18, 6, 3);
        fillOut("#3aa0ff", 1.8);
        ctx.beginPath();
        ctx.moveTo(x - 6, shY - bob);
        ctx.quadraticCurveTo(x - 16, shY - 2 + fl, x - 26, shY + 2 - fl);
        ctx.lineTo(x - 25, shY + 7 - fl);
        ctx.quadraticCurveTo(x - 15, shY + 4 + fl, x - 5, shY + 4);
        ctx.closePath();
        fillOut("#3aa0ff", 1.8);
    }
    drawLeg(x, hipY, footY, legF, PANTS);
    drawRunnerHead(x + 3, headY - bob, danger, Math.abs(s) * 0.8, false, phase);
    drawArm(x + 3, shY + 3 - bob, armF, SHIRT);
}
/** Koca kafa: yumurta biçimli baş, havaya dikilen perçem, iri gözler, patates burun, gedikli diş */
function drawRunnerHead(hx, headY, danger, open, sweat, phase = 0) {
    // perçem (koşarken zıplar)
    const fl = Math.sin(phase * 2) * 2.5;
    ctx.beginPath();
    ctx.moveTo(hx - 4, headY - 11);
    ctx.quadraticCurveTo(hx - 8 + fl, headY - 26, hx + 2 + fl, headY - 25);
    ctx.quadraticCurveTo(hx + 6 + fl, headY - 24, hx + 3 + fl, headY - 19);
    ctx.quadraticCurveTo(hx + 0 + fl, headY - 20, hx + 1, headY - 13);
    ctx.closePath();
    fillOut(HAIR, 2);
    // kulak
    ell(hx - 9, headY + 2, 3.6, 4.6);
    fillOut(SKIN, 2);
    ctx.strokeStyle = SKIN_D;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hx - 9, headY + 2, 1.8, -1, 1.6);
    ctx.stroke();
    // baş
    ell(hx + 1, headY, 12, 13.5, -0.08);
    fillOut(SKIN, 2.5);
    // dağınık saç
    ctx.beginPath();
    ctx.moveTo(hx - 11.5, headY + 1);
    ctx.quadraticCurveTo(hx - 15, headY - 6, hx - 11, headY - 9);
    ctx.quadraticCurveTo(hx - 12, headY - 15, hx - 5, headY - 13.5);
    ctx.quadraticCurveTo(hx - 1, headY - 18, hx + 4, headY - 13.5);
    ctx.quadraticCurveTo(hx + 10, headY - 15, hx + 12, headY - 8);
    ctx.quadraticCurveTo(hx + 6, headY - 10, hx + 2, headY - 8);
    ctx.quadraticCurveTo(hx - 3, headY - 9, hx - 5, headY - 5);
    ctx.quadraticCurveTo(hx - 7, headY - 2, hx - 7, headY + 3);
    ctx.closePath();
    fillOut(HAIR, 2);
    if (g.level === 2) {
        // kırmızı ponponlu bere
        ctx.beginPath();
        ctx.moveTo(hx - 13, headY - 2);
        ctx.quadraticCurveTo(hx - 13, headY - 20, hx + 1, headY - 20);
        ctx.quadraticCurveTo(hx + 13, headY - 20, hx + 13.5, headY - 5);
        ctx.closePath();
        fillOut("#e8433a", 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(hx - 12.5, headY - 7, 26, 4.5);
        circ(hx - 7, headY - 21, 4.5);
        fillOut("#ffffff", 1.6);
        const bt = (g.time * 1.6) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - bt)})`;
        circ(hx + 20 + bt * 14, headY + 8 - bt * 6, 2.5 + bt * 4);
        ctx.fill();
    }
    // hız çizgileri
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx - 16, headY - 6);
    ctx.lineTo(hx - 22, headY - 7);
    ctx.moveTo(hx - 15, headY - 1);
    ctx.lineTo(hx - 21, headY);
    ctx.stroke();
    // yanak pembeliği + çiller
    ctx.fillStyle = "rgba(240, 110, 100, 0.45)";
    ell(hx + 2, headY + 6, 3.5, 2.2);
    ctx.fill();
    ctx.fillStyle = "#c98552";
    circ(hx - 1, headY + 3, 0.8);
    ctx.fill();
    circ(hx + 1.5, headY + 2.2, 0.8);
    ctx.fill();
    circ(hx + 0.5, headY + 4.8, 0.8);
    ctx.fill();
    // iri gözler (tehlikede geriye, Paris'e bakar; korkunca büyür)
    const look = danger > 0.6 ? -1.6 : 1.1;
    const big = danger > 0.6 ? 0.8 : 0;
    ell(hx + 4, headY - 3, 3.6 + big, 4.6 + big);
    fillOut("#fff", 1.6);
    ell(hx + 10.5, headY - 3.4, 3.2 + big, 4.3 + big);
    fillOut("#fff", 1.6);
    ctx.fillStyle = OUT;
    circ(hx + 4 + look, headY - 2.4, 1.9);
    ctx.fill();
    circ(hx + 10.5 + look, headY - 2.8, 1.8);
    ctx.fill();
    ctx.fillStyle = "#fff";
    circ(hx + 4.6 + look, headY - 3.2, 0.6);
    ctx.fill();
    circ(hx + 11.1 + look, headY - 3.6, 0.6);
    ctx.fill();
    // kalın kaşlar
    ctx.strokeStyle = HAIR;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    const lift = danger > 0.6 ? 2 : 0;
    ctx.beginPath();
    ctx.moveTo(hx + 1, headY - 8.5 - lift);
    ctx.lineTo(hx + 6.5, headY - 9.5 - lift);
    ctx.moveTo(hx + 8.5, headY - 9.7 - lift);
    ctx.lineTo(hx + 13, headY - 8.8 - lift * 0.5);
    ctx.stroke();
    // ağız: nefes nefese, gedikli iki ön diş
    ell(hx + 8, headY + 8.4, 4.4, 2.3 + open * 1.6);
    fillOut("#7a1f16", 1.6);
    ctx.fillStyle = "#fff";
    ctx.fillRect(hx + 5.9, headY + 6.3, 2, 2.2);
    ctx.fillRect(hx + 8.4, headY + 6.3, 2, 2.2);
    ctx.fillStyle = "#ff7a8a";
    ell(hx + 8, headY + 9.6 + open * 0.8, 2.4, 1 + open * 0.5);
    ctx.fill();
    // patates burun (kocaman, kırmızımsı)
    ell(hx + 14.5, headY + 2.2, 4.6, 3.9, 0.2);
    fillOut(SKIN_D, 2);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    circ(hx + 15.5, headY + 0.8, 1.2);
    ctx.fill();
    // ter damlası
    if (danger > 0.45 || sweat) {
        const ty = headY - 8 + ((g.time * 30) % 12);
        ctx.beginPath();
        ctx.moveTo(hx - 11, ty - 4);
        ctx.quadraticCurveTo(hx - 14, ty + 1, hx - 11, ty + 2);
        ctx.quadraticCurveTo(hx - 8, ty + 1, hx - 11, ty - 4);
        fillOut("#8fd3ff", 1.2);
    }
}
/** Eğilip kayma: ayaklar önde, gövde geriye yatık. Baş en fazla ~40 birim yükselir. */
function drawRunnerSlide(x, footY, danger) {
    const hipX = x - 6, hipY = footY - 9;
    const shX = x - 22, shY = footY - 22;
    // toz bulutu + kıvılcım
    ctx.fillStyle = g.level === 2 ? "rgba(255,255,255,0.9)" : "rgba(220, 210, 190, 0.45)";
    for (let i = 0; i < 4; i++) {
        const t = (g.time * 5 + i / 4) % 1;
        circ(x - 50 - t * 40, footY - 3 - t * 10, 2 + t * 5);
        ctx.fill();
    }
    // arka kol yere dayalı
    limbO([[shX + 2, shY + 3], [shX - 6, shY + 10], [shX - 10, footY - 3]], 4, SKIN);
    circ(shX - 10, footY - 3, 3.6);
    fillOut(SKIN, 1.8);
    // arka bacak (bükük)
    limbO([[hipX, hipY], [x + 8, footY - 18]], 7, PANTS_B);
    limbO([[x + 8, footY - 18], [x + 15, footY - 7]], 4.5, "#fff");
    ell(x + 19, footY - 6, 7.5, 4, -0.3);
    fillOut("#e8433a", 2);
    // gövde (çizgili tişört)
    limbO([[hipX, hipY], [shX, shY]], 16, SHIRT);
    ctx.strokeStyle = STRIPE;
    ctx.lineWidth = 3;
    ctx.lineCap = "butt";
    const mx = (hipX + shX) / 2, my = (hipY + shY) / 2;
    ctx.beginPath();
    ctx.moveTo(mx - 2 - 4, my - 2 - 5);
    ctx.lineTo(mx - 2 + 4, my - 2 + 5);
    ctx.moveTo(mx + 4 - 4, my + 3 - 5);
    ctx.lineTo(mx + 4 + 4, my + 3 + 5);
    ctx.stroke();
    ctx.lineCap = "round";
    // ön bacak (dümdüz ileri)
    limbO([[hipX, hipY], [x + 10, footY - 7]], 7, PANTS);
    limbO([[x + 10, footY - 7], [x + 22, footY - 5]], 4.5, "#fff");
    ell(x + 27, footY - 6, 8, 4.2, -0.15);
    fillOut("#e8433a", 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + 19, footY - 3.2, 16, 2);
    // baş
    drawRunnerHead(shX - 6, shY - 12, danger, 1.6, true, g.time * 10);
    // ön kol: dengede, öne uzanmış
    limbO([[shX + 3, shY + 2], [shX + 12, shY - 3], [shX + 21, shY - 8]], 4, SKIN);
    ell(shX + 6, shY, 5, 4.5, -0.5);
    fillOut(SHIRT, 2);
    circ(shX + 21, shY - 8, 3.8);
    fillOut(SKIN, 1.8);
}
function drawRunner(x, footY, phase, pose, blink) {
    if (blink && Math.floor(g.time * 14) % 2 === 0)
        ctx.globalAlpha = 0.45;
    const danger = dangerLevel();
    // gölge (raya / tren çatısına)
    const shadowY = groundY - g.floor;
    const sw = Math.max(6, 16 - (shadowY - footY) * 0.08);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ell(x + (pose === "slide" ? -20 : 0), shadowY + 1, pose === "slide" ? 44 : sw, 3.5);
    ctx.fill();
    if (pose === "slide") {
        drawRunnerSlide(x, footY, danger);
    }
    else {
        drawRunnerBody(x, footY, phase, pose, danger);
    }
    ctx.globalAlpha = 1;
}
// ---------- Paris: dev patates adam ----------
const SPOTS = [[-26, -34, 5, 3.5], [22, 22, 6, 4], [-32, 26, 4.5, 3.5], [8, -56, 4, 3], [-8, 48, 5, 3.5], [-40, -4, 3.5, 3]];
function potatoPath(cx, cy, rx, ry) {
    const n = 28;
    const pts = [];
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const f = 1 + 0.045 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a + 2) + 0.02 * Math.cos(7 * a);
        const px = Math.cos(a) * rx * f, py = Math.sin(a) * ry * f;
        pts.push([cx + px * Math.cos(0.1) - py * Math.sin(0.1), cy + px * Math.sin(0.1) + py * Math.cos(0.1)]);
    }
    ctx.beginPath();
    const mid = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    const m0 = mid(0);
    ctx.moveTo(m0[0], m0[1]);
    for (let i = 1; i <= n; i++) {
        const m = mid(i);
        ctx.quadraticCurveTo(pts[i % n][0], pts[i % n][1], m[0], m[1]);
    }
    ctx.closePath();
}
function drawParisArm(x, y, ang, len = 30) {
    const ex = x + Math.sin(ang) * len, ey = y + Math.cos(ang) * len;
    limbO([[x, y], [ex, ey]], 9, "#c4914a");
    circ(ex, ey, 8.5);
    fillOut("#d9a85a", 2.5);
    ell(ex + Math.sin(ang) * 6, ey + Math.cos(ang) * 6 - 2, 3, 4, ang);
    fillOut("#d9a85a", 1.8); // başparmak
}
let parisEyes = [0, 0, 0]; // karanlıkta parlayan gözler için son konum
/** mode: 0 kovalama, 1 patates fırlatmaya hazırlanma, 2 yakalayıp başının üstüne kaldırma */
function drawParis(cx, footY, t, danger, mode = 0) {
    const rx = 58, ry = 76;
    const bob = mode === 2 ? Math.abs(Math.sin(t * 14)) * 4 : Math.abs(Math.sin(t * 9)) * 6;
    const cy = footY - ry - 22 - bob;
    // gölge
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ell(cx + 4, footY + 1, 52, 6);
    ctx.fill();
    // Bacaklar + kocaman spor ayakkabılar
    const ls = Math.sin(t * 12) * 10;
    limbO([[cx - 20, cy + ry - 14], [cx - 20 + ls, footY - 6]], 10, "#b07b3c");
    limbO([[cx + 20, cy + ry - 14], [cx + 20 - ls, footY - 6]], 10, "#c4914a");
    for (const [fx, col] of [[cx - 14 + ls, "#a8322a"], [cx + 26 - ls, "#d8423a"]]) {
        ctx.beginPath();
        ctx.moveTo(fx - 13, footY - 1);
        ctx.quadraticCurveTo(fx - 13, footY - 12, fx - 2, footY - 12);
        ctx.quadraticCurveTo(fx + 12, footY - 10, fx + 14, footY - 1);
        ctx.closePath();
        fillOut(col, 2.5);
        ctx.fillStyle = "#fff";
        ctx.fillRect(fx - 12, footY - 3.5, 25, 2.5);
    }
    // Arka kol
    const arm = Math.sin(t * 10);
    if (mode === 1) {
        // kolu geride, elinde küçük patates
        drawParisArm(cx - rx + 14, cy - 4, Math.PI + 0.9, 36);
        const hx = cx - rx + 14 + Math.sin(Math.PI + 0.9) * 36, hy = cy - 4 + Math.cos(Math.PI + 0.9) * 36;
        ell(hx - 4, hy - 8, 9, 7, 0.3);
        fillOut("#d9a85a", 2);
    }
    else if (mode === 2) {
        limbO([[cx - rx + 16, cy - 10], [cx - 34, cy - ry - 18]], 9, "#c4914a");
        circ(cx - 34, cy - ry - 18, 8.5);
        fillOut("#d9a85a", 2.5);
    }
    else
        drawParisArm(cx - rx + 14, cy - 4, -1.9 - arm * 0.6);
    // Gövde: patates
    potatoPath(cx, cy, rx, ry);
    ctx.fillStyle = "#e0b46a";
    ctx.fill();
    ctx.save();
    potatoPath(cx, cy, rx, ry);
    ctx.clip();
    ctx.fillStyle = "#c79348";
    ell(cx - 30, cy + 34, rx, ry * 0.9, 0.3);
    ctx.fill(); // gölge tarafı
    ctx.fillStyle = "#f0cf8e";
    ell(cx - 16, cy - 44, 20, 13, -0.4);
    ctx.fill(); // parlaklık
    ctx.restore();
    potatoPath(cx, cy, rx, ry);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // patates gözleri (benekler) + minik filiz
    for (const [sx, sy, w, h] of SPOTS) {
        ell(cx + sx, cy + sy, w, h, 0.4);
        ctx.fillStyle = "#9a6a30";
        ctx.fill();
    }
    ctx.strokeStyle = "#5fa83a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - 58);
    ctx.quadraticCurveTo(cx + 4, cy - 70, cx - 4, cy - 74);
    ctx.stroke();
    ell(cx - 4, cy - 75, 5, 2.5, -0.5);
    fillOut("#7cc44e", 1.5);
    // Gözler
    const ey = cy - 30;
    const focus = 3 + danger * 2;
    parisEyes = [cx + 12, cx + 40, ey];
    for (const ex of [cx + 12, cx + 40]) {
        if (mode === 2) { // kahkaha: gözler mutlu yay
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(ex, ey + 4, 8, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
            continue;
        }
        ell(ex, ey, 11.5, 13.5);
        fillOut("#fff", 2.5);
        ctx.fillStyle = OUT;
        circ(ex + focus, ey + 2, 5.5);
        ctx.fill();
        ctx.fillStyle = "#fff";
        circ(ex + focus + 2, ey - 0.5, 1.8);
        ctx.fill();
    }
    // Kızgın kaşlar
    limbO([[cx + 1, ey - 21], [cx + 22, ey - 14]], 4, "#6b4318");
    limbO([[cx + 52, ey - 21], [cx + 31, ey - 14]], 4, "#6b4318");
    // Yanaklar
    ctx.fillStyle = "rgba(235, 120, 90, 0.35)";
    ell(cx + 4, cy - 6, 7, 4);
    ctx.fill();
    ell(cx + 52, cy - 6, 6, 4);
    ctx.fill();
    // Ağız (yaklaştıkça açılır)
    const open = mode === 2 ? 16 + Math.abs(Math.sin(t * 14)) * 5 : 4 + danger * 14;
    ell(cx + 28, cy + 4, 17, open);
    fillOut("#6e1a12", 2.5);
    if (open > 7) {
        ctx.fillStyle = "#e86a6a";
        ell(cx + 28, cy + 4 + open * 0.5, 9, open * 0.35);
        ctx.fill();
    }
    if (danger > 0.35) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(cx + 19, cy + 4 - open + 1.5, 6, 5);
        ctx.fillRect(cx + 31, cy + 4 - open + 1.5, 6, 5);
    }
    // Ön kol: kaçana uzanıyor (yakalayınca yukarıda)
    if (mode === 2) {
        limbO([[cx + rx - 12, cy - 4], [cx + 36, cy - ry - 18]], 9, "#c4914a");
        circ(cx + 36, cy - ry - 18, 8.5);
        fillOut("#d9a85a", 2.5);
    }
    else
        drawParisArm(cx + rx - 10, cy + 6, 1.55 + arm * 0.6 - danger * 0.3);
    if (mode === 1)
        speech(cx + 92, cy - ry + 2, "Al sana!");
    if (mode === 2 || hideNames)
        return; // yakalarken isim etiketi yerine konuşma balonu
    // İsim etiketi
    font(14, "900");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ty = cy - ry - 22;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    rrect(cx - 30, ty - 11, 60, 22, 8);
    ctx.fill();
    ctx.fillStyle = "#ffcf6e";
    ctx.fillText("Paris", cx, ty + 1);
}
// =====================================================================
// ---------- 2. bölüm: Erciyes Dağı (Kayseri) ----------
// Dünya SLOPE açısıyla yokuş yukarı eğik çizilir; gök ve uzaktaki dağ düz kalır.
// =====================================================================
const SNOW_SKY = [
    { top: "#2f7fd6", bot: "#bfe1fb", mount: "#7d7488", mountD: "#655c72", snow: "#ffffff", snowD: "#d6e3f3", hill: "#e3edf8", hillD: "#c9d9ec", pine: "#2f6b47", pineD: "#24553a", ground: "#f4f8fd", groundD: "#d7e5f4", city: "#9fb0c8" },
    { top: "#3a3c86", bot: "#f6a26a", mount: "#6b5178", mountD: "#57425f", snow: "#ffe3d0", snowD: "#e8b8a8", hill: "#f0d6cc", hillD: "#d9b8b0", pine: "#3a4f3e", pineD: "#2c3d30", ground: "#fbe9e0", groundD: "#e6c9c0", city: "#7a6a8a" },
    { top: "#070d24", bot: "#1f2f5a", mount: "#262c44", mountD: "#1c2136", snow: "#c9d6ee", snowD: "#9aa9c8", hill: "#3b4766", hillD: "#2f3a56", pine: "#16261e", pineD: "#101c16", ground: "#b9c6de", groundD: "#8e9cba", city: "#ffd678" },
];
/** Eğik dünyaya geçiş: koşucunun ayağı merkez olacak şekilde döndürür */
function applySlope() {
    ctx.translate(runnerX, groundY);
    ctx.rotate(-slopeA());
    ctx.translate(-runnerX, -groundY);
}
function climb01() { return Math.max(0, Math.min(1, (altM() - 2150) / (SUMMIT_M - 2150))); }
/** Düz katman: gök, güneş/ay, Kayseri ovası, Erciyes'in kendisi */
function drawMountainSky() {
    const P = SNOW_SKY[g.sky];
    const sk = ctx.createLinearGradient(0, 0, 0, groundY);
    sk.addColorStop(0, P.top);
    sk.addColorStop(1, P.bot);
    ctx.fillStyle = sk;
    ctx.fillRect(-200, -200, viewW + 400, viewH + 400);
    if (g.sky === 2) {
        ctx.fillStyle = "#fff";
        for (let i = 0; i < 50; i++) {
            const tw = 0.6 + 0.4 * Math.sin(g.time * 3 + i);
            ctx.fillRect(hash(i) * viewW, hash(i + 99) * (groundY - 140), 1.6 * tw, 1.6 * tw);
        }
    }
    const sunX = viewW * 0.18;
    if (g.sky === 0) {
        ctx.fillStyle = "rgba(255,240,170,0.35)";
        circ(sunX, 58, 34);
        ctx.fill();
        ctx.fillStyle = "#fff1a8";
        circ(sunX, 58, 22);
        ctx.fill();
    }
    else if (g.sky === 1) {
        ctx.fillStyle = "rgba(255,140,80,0.35)";
        circ(sunX, groundY - 120, 52);
        ctx.fill();
        ctx.fillStyle = "#ff9a52";
        circ(sunX, groundY - 120, 36);
        ctx.fill();
    }
    else {
        ctx.fillStyle = "#f4f1dc";
        circ(sunX, 54, 16);
        ctx.fill();
        ctx.fillStyle = P.top;
        circ(sunX + 7, 49, 14);
        ctx.fill();
    }
    // Bulutlar
    ctx.fillStyle = g.sky === 2 ? "rgba(120,140,180,0.25)" : "rgba(255,255,255,0.8)";
    const off = g.bgOff;
    for (let i = -1; i < viewW / 300 + 2; i++) {
        const idx = Math.floor((off * 0.03) / 300) + i;
        const cx = i * 300 - ((off * 0.03) % 300) + hash(idx) * 120, cy = 34 + hash(idx + 7) * 60;
        if (hash(idx + 3) < 0.4)
            continue;
        ell(cx, cy, 34, 10);
        ctx.fill();
        ell(cx + 20, cy - 7, 22, 11);
        ctx.fill();
        ell(cx - 18, cy - 4, 18, 8);
        ctx.fill();
    }
    // Erciyes: tırmandıkça yaklaşır ve büyür (iki tepeli, karlı volkan)
    const c = climb01();
    const mx = viewW * 0.7 - c * viewW * 0.12 - (off * 0.004) % 40, base = groundY - 10;
    const H = 190 + c * 120, W = 330 + c * 190;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mx - W, base);
    ctx.quadraticCurveTo(mx - W * 0.45, base - H * 0.35, mx - W * 0.16, base - H * 0.86);
    ctx.lineTo(mx - W * 0.08, base - H * 0.93);
    ctx.lineTo(mx - W * 0.03, base - H * 0.88);
    ctx.lineTo(mx + W * 0.02, base - H); // asıl zirve
    ctx.lineTo(mx + W * 0.07, base - H * 0.9);
    ctx.lineTo(mx + W * 0.12, base - H * 0.94); // küçük Erciyes
    ctx.lineTo(mx + W * 0.2, base - H * 0.8);
    ctx.quadraticCurveTo(mx + W * 0.5, base - H * 0.3, mx + W, base);
    ctx.closePath();
    ctx.fillStyle = P.mount;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = P.mountD;
    ctx.beginPath();
    ctx.moveTo(mx + W * 0.02, base - H);
    ctx.lineTo(mx + W, base);
    ctx.lineTo(mx + W * 0.1, base);
    ctx.closePath();
    ctx.fill();
    // kar örtüsü: tırtıklı alt kenar
    ctx.fillStyle = P.snow;
    ctx.beginPath();
    ctx.moveTo(mx - W, base - H * 0.5);
    for (let i = 0; i <= 16; i++) {
        const x = mx - W + (i / 16) * W * 2;
        ctx.lineTo(x, base - H * (0.48 + 0.1 * Math.sin(i * 1.7)) + (i % 2 ? 14 : -4));
    }
    ctx.lineTo(mx + W, base - H * 1.2);
    ctx.lineTo(mx - W, base - H * 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = P.snowD;
    ctx.beginPath();
    ctx.moveTo(mx + W * 0.02, base - H);
    ctx.lineTo(mx + W * 0.55, base - H * 0.42);
    ctx.lineTo(mx + W * 0.1, base - H * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = P.snowD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const k of [-0.5, -0.3, 0.35, 0.6]) {
        ctx.moveTo(mx + W * k * 0.25, base - H * 0.85);
        ctx.lineTo(mx + W * k * 0.8, base - H * 0.5);
    }
    ctx.stroke();
    ctx.restore();
    // Kayseri ovası ve şehir (başta görünür, tırmandıkça aşağıda kalır)
    const cityA = Math.max(0, 1 - c * 1.6);
    if (cityA > 0) {
        ctx.globalAlpha = cityA;
        ctx.fillStyle = P.city;
        const cy = groundY - 20 + c * 60;
        for (let k = 0; k < 22; k++) {
            const bx = (k * 46 - (off * 0.02) % 46) - 40, bh = 12 + hash(k * 7) * 26;
            ctx.fillRect(bx, cy - bh, 30, bh + 30);
            if (k % 6 === 2) {
                ctx.fillRect(bx + 12, cy - bh - 34, 4, 34);
                ctx.beginPath();
                ctx.moveTo(bx + 12, cy - bh - 34);
                ctx.lineTo(bx + 14, cy - bh - 44);
                ctx.lineTo(bx + 16, cy - bh - 34);
                ctx.fill();
            }
            if (k % 9 === 5) {
                ctx.beginPath();
                ctx.arc(bx + 15, cy - bh, 12, Math.PI, 0);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;
    }
}
/** Eğik katman: karlı tepeler, çam ormanı, telesiyej hattı, pist ve zemin */
function drawSnowWorld(off) {
    const P = SNOW_SKY[g.sky];
    const L = -viewW, R = viewW * 2;
    // uzak karlı tepeler
    for (const [par, base, amp, col] of [[0.15, 70, 40, P.hillD], [0.3, 40, 30, P.hill]]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(L, groundY);
        const o = off * par;
        for (let x = L; x <= R; x += 16)
            ctx.lineTo(x, groundY - base - amp * (0.5 + 0.5 * Math.sin((x + o) * 0.005)) - amp * 0.4 * Math.sin((x + o) * 0.013 + 1));
        ctx.lineTo(R, groundY);
        ctx.closePath();
        ctx.fill();
    }
    // çam ormanı
    const no = off * 0.5, NG = 70;
    for (let i = Math.floor((no + L) / NG); i <= Math.floor((no + R) / NG); i++) {
        if (hash(i * 3 + 5) < 0.3)
            continue;
        const x = i * NG - no + hash(i) * 40, h = 50 + hash(i + 11) * 50;
        drawPine(x, groundY - 12 - hash(i + 4) * 14, h, P);
    }
    // telesiyej hattı: direkler, halat, sallanan koltuklar
    const TW = 520, lo = off * 0.7, cy0 = groundY - 205;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L, cy0);
    ctx.lineTo(R, cy0);
    ctx.stroke();
    for (let i = Math.floor((lo + L) / TW); i <= Math.floor((lo + R) / TW); i++) {
        const x = i * TW - lo;
        ctx.fillStyle = "#6f7780";
        ctx.fillRect(x - 4, cy0 - 6, 8, groundY - cy0);
        rrect(x - 22, cy0 - 10, 44, 8, 2);
        fillOut("#8a939c", 1.5);
    }
    const CH = 130, co = (off * 0.7 + g.time * 40) % CH;
    for (let x = L - co; x < R; x += CH) {
        const k = Math.floor((x + off * 0.7 + g.time * 40) / CH);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, cy0);
        ctx.lineTo(x, cy0 + 26);
        ctx.stroke();
        rrect(x - 11, cy0 + 24, 22, 5, 2);
        fillOut("#3d4452", 1.2);
        if (hash(k) < 0.5) {
            ctx.fillStyle = P_SHIRT[k % P_SHIRT.length];
            rrect(x - 5, cy0 + 12, 10, 13, 3);
            ctx.fill();
            ctx.fillStyle = "#e85d75";
            circ(x, cy0 + 9, 4);
            ctx.fill();
        }
    }
    // zemin (geniş, ekranın köşelerini de kaplar)
    const gr = ctx.createLinearGradient(0, groundY, 0, groundY + 120);
    gr.addColorStop(0, P.ground);
    gr.addColorStop(1, P.groundD);
    ctx.fillStyle = gr;
    ctx.fillRect(L, groundY, R - L, viewH + 400);
    // pist kenarı direkleri (turuncu-siyah)
    const PS = 240, po = off % PS;
    for (let x = L - po; x < R; x += PS) {
        ctx.fillStyle = "#ff7a2a";
        ctx.fillRect(x, groundY - 34, 4, 30);
        ctx.fillStyle = OUT;
        ctx.fillRect(x, groundY - 26, 4, 5);
        ctx.fillRect(x, groundY - 14, 4, 5);
    }
    // ratrak izleri (çizgili kar)
    ctx.strokeStyle = g.sky === 2 ? "rgba(60,70,100,0.35)" : "rgba(150,175,205,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const y of [groundY + 8, groundY + 15, groundY + 22, groundY + 40]) {
        ctx.moveTo(L, y);
        ctx.lineTo(R, y);
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    const so = off % 30;
    for (let x = L - so; x < R; x += 30)
        ctx.fillRect(x, groundY + 1, 12, 2);
    ctx.fillStyle = g.sky === 2 ? "#dfe8f8" : "#ffffff";
    ctx.fillRect(L, groundY - 2, R - L, 4);
}
function drawPine(x, base, h, P) {
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(x - 3, base - 10, 6, 12);
    for (let k = 0; k < 3; k++) {
        const y0 = base - 8 - k * h * 0.28, w = h * (0.42 - k * 0.1);
        ctx.beginPath();
        ctx.moveTo(x - w, y0);
        ctx.lineTo(x, y0 - h * 0.45);
        ctx.lineTo(x + w, y0);
        ctx.closePath();
        ctx.fillStyle = k % 2 ? P.pineD : P.pine;
        ctx.fill();
        ctx.fillStyle = P.snow;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.55, y0 - h * 0.2);
        ctx.lineTo(x, y0 - h * 0.45);
        ctx.lineTo(x + w * 0.5, y0 - h * 0.22);
        ctx.quadraticCurveTo(x, y0 - h * 0.28, x - w * 0.55, y0 - h * 0.2);
        ctx.fill();
    }
}
/** Dinlenme noktası: kütük dağ evi, kapı tabelası, Kayseri afişleri, bekleyen kayakçılar */
const ADS2 = [
    { title: "KAYSERİ MANTISI", sub: "Kaşığa 40 tane sığar!", bg: "#fff3dc", fg: "#8a2a1a", icon: 7 },
    { title: "SUCUK EKMEK", sub: "Kaçarken ye!", bg: "#c0392b", fg: "#fff", icon: 8 },
    { title: "SICAK SALEP", sub: "İçini ısıtır", bg: "#f5e6c8", fg: "#5a3410", icon: 9 },
    { title: "KAYAK OKULU", sub: "Önce düşmeyi öğren!", bg: "#2f8fe0", fg: "#fff", icon: 10 },
    { title: "TELEFERİK", sub: "Yürümekten iyidir!", bg: "#ffcf6e", fg: "#5a3410", icon: 10 },
    { title: "PASTIRMA?", sub: "Bu sefer kovalıyor!", bg: "#7a1f1f", fg: "#ffe08a", icon: 8 },
];
function drawCheckpoint(st) {
    const x0 = st.x, x1 = st.x + st.len;
    if (x1 < -200 || x0 > viewW + 200)
        return;
    const durak = ERCIYES[st.idx];
    // dağ evi (iki tane), arada afişler
    for (const hx of [x0 + 120, x0 + 900]) {
        if (hx > viewW + 300 || hx + 380 < -200)
            continue;
        const top = groundY - 150;
        ctx.fillStyle = "#7a4a26";
        ctx.fillRect(hx, top, 380, 150);
        ctx.strokeStyle = "#5c341a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let y = top + 15; y < groundY; y += 15) {
            ctx.moveTo(hx, y);
            ctx.lineTo(hx + 380, y);
        }
        ctx.stroke();
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(hx, top, 380, 150);
        // karlı çatı
        ctx.beginPath();
        ctx.moveTo(hx - 24, top + 4);
        ctx.lineTo(hx + 190, top - 60);
        ctx.lineTo(hx + 404, top + 4);
        ctx.closePath();
        fillOut("#5c341a", 2.5);
        ctx.beginPath();
        ctx.moveTo(hx - 26, top + 2);
        ctx.lineTo(hx + 190, top - 64);
        ctx.lineTo(hx + 406, top + 2);
        ctx.quadraticCurveTo(hx + 300, top - 22, hx + 190, top - 50);
        ctx.quadraticCurveTo(hx + 80, top - 20, hx - 26, top + 2);
        fillOut("#ffffff", 2);
        // sıcak ışıklı pencereler
        for (const wx of [hx + 40, hx + 300]) {
            rrect(wx, top + 30, 44, 36, 3);
            fillOut(g.sky === 2 ? "#ffd678" : "#ffe7a8", 2.5);
            ctx.fillStyle = OUT;
            ctx.fillRect(wx + 20.5, top + 30, 3, 36);
            ctx.fillRect(wx, top + 46.5, 44, 3);
        }
        drawPoster(hx + 130, top + 22, 112, 92, st.idx * 3 + (hx > x0 + 500 ? 1 : 0));
    }
    // büyük kapı tabelası (ahşap direkler + mavi tabela + kırmızı yükseklik rozeti)
    for (const sx of [x0 + 560, x0 + 1340]) {
        if (sx > viewW + 120 || sx + 220 < -120)
            continue;
        const sy = groundY - 175;
        ctx.fillStyle = "#6b4a2a";
        ctx.fillRect(sx + 14, sy + 30, 8, 145);
        ctx.fillRect(sx + 198, sy + 30, 8, 145);
        rrect(sx, sy, 220, 44, 6);
        ctx.fillStyle = "#1d3f80";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(sx + 4, sy + 2);
        ctx.quadraticCurveTo(sx + 110, sy - 12, sx + 216, sy + 2);
        ctx.lineTo(sx + 216, sy + 5);
        ctx.quadraticCurveTo(sx + 110, sy - 4, sx + 4, sy + 5);
        ctx.fill();
        ctx.fillStyle = "#e8433a";
        rrect(sx + 6, sy + 8, 62, 28, 5);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText("▲" + durak.hat, 58, 12, "900");
        ctx.fillText("▲" + durak.hat, sx + 37, sy + 22.5);
        fitText(durak.ad, 140, 17);
        ctx.fillText(durak.ad, sx + 143, sy + 23);
    }
    // bekleyen kayakçılar
    let k = 0;
    for (let x = x0 + 260; x < x1 - 80; x += 360, k++) {
        if (x < -30 || x > viewW + 30)
            continue;
        drawSkier(x, groundY - 3, st.idx * 13 + k * 7 + 3, false, k % 2 === 1);
    }
}
/** Kayakçı: kask + gözlük, kayaklar, batonlar. moving: yokuş aşağı süzülür (sola bakar) */
function drawSkier(cx, footY, seed, moving, faceLeft) {
    const suit = P_SHIRT[seed % P_SHIRT.length], pants = ["#2c3e50", "#1f3a5f", "#e85d75", "#455a64"][(seed >> 2) % 4];
    const helm = ["#ffffff", "#ffd23a", "#e8433a", "#2f8fe0"][(seed >> 3) % 4];
    ctx.save();
    ctx.translate(cx, footY);
    if (faceLeft || moving)
        ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ell(0, 0, 18, 3);
    ctx.fill();
    if (!moving) {
        // ayakta: kayaklar dik tutulmuş
        limbO([[-16, -2], [-12, -62]], 3.5, "#e8433a");
        limbO([[-12, -2], [-8, -62]], 3.5, "#2f8fe0");
    }
    else {
        limbO([[-26, -2], [26, -2], [30, -7]], 3.5, "#e8433a"); // kayaklar
        // kar püskürtmesi (arkada)
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        for (let i = 0; i < 4; i++) {
            const t = (g.time * 4 + i / 4) % 1;
            circ(-30 - t * 26, -4 - t * 14, 2 + t * 4);
            ctx.fill();
        }
    }
    const crouch = moving ? 6 : 0;
    limbO([[-3, -26 + crouch], [moving ? 4 : -3, -14], [-3, -3]], 5.5, pants);
    limbO([[3, -26 + crouch], [moving ? 10 : 3, -14], [3, -3]], 5.5, pants);
    ell(-1, -3, 5, 2.6);
    fillOut("#30343f", 1.5);
    ell(5, -3, 5, 2.6);
    fillOut("#30343f", 1.5);
    ctx.save();
    ctx.translate(0, crouch);
    ctx.rotate(moving ? 0.25 : 0);
    rrect(-9, -49, 18, 25, 6);
    fillOut(suit, 2.2);
    // baton
    limbO([[4, -40], [12, -30]], 4, suit);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -32);
    ctx.lineTo(moving ? 26 : 16, -2);
    ctx.stroke();
    circ(1, -57, 8);
    fillOut("#f1c27d", 2.2);
    ctx.beginPath();
    ctx.arc(1, -58, 8.6, Math.PI * 0.95, Math.PI * 2.05);
    ctx.closePath();
    fillOut(helm, 2);
    rrect(0, -61, 11, 6, 3);
    fillOut("#ffb347", 1.6); // kayak gözlüğü
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(3, -60, 3, 2);
    ctx.restore();
    ctx.restore();
}
/** 2. bölüm engelleri; çizdiyse true */
function drawSnowObstacle(o) {
    const x = o.x, base = groundY, P = SNOW_SKY[g.sky];
    switch (o.kind) {
        case 0:
        case 3: { // karlı kaya(lar)
            for (let i = 0; i < (o.kind === 3 ? 2 : 1); i++) {
                const bx = x + i * 36;
                ctx.beginPath();
                ctx.moveTo(bx, base);
                ctx.lineTo(bx + 3, base - 18);
                ctx.lineTo(bx + 12, base - 30);
                ctx.lineTo(bx + 26, base - 27);
                ctx.lineTo(bx + 35, base - 12);
                ctx.lineTo(bx + 36, base);
                ctx.closePath();
                fillOut(i ? "#7d7488" : "#8d8594", 2.5);
                ctx.beginPath();
                ctx.moveTo(bx + 4, base - 19);
                ctx.lineTo(bx + 12, base - 31);
                ctx.lineTo(bx + 26, base - 28);
                ctx.lineTo(bx + 32, base - 18);
                ctx.quadraticCurveTo(bx + 18, base - 22, bx + 4, base - 19);
                fillOut("#ffffff", 1.8);
                ctx.fillStyle = "rgba(0,0,0,0.15)";
                ctx.beginPath();
                ctx.moveTo(bx + 22, base - 10);
                ctx.lineTo(bx + 34, base - 6);
                ctx.lineTo(bx + 34, base);
                ctx.lineTo(bx + 20, base);
                ctx.fill();
            }
            return true;
        }
        case 1: { // kardan adam (havuç burun, atkı, kömür gözler)
            const cx = x + 12;
            circ(cx, base - 12, 13);
            fillOut("#ffffff", 2.5);
            circ(cx, base - 32, 10);
            fillOut("#ffffff", 2.5);
            circ(cx, base - 46, 7.5);
            fillOut("#ffffff", 2.5);
            ctx.fillStyle = OUT;
            circ(cx - 2, base - 48, 1.4);
            ctx.fill();
            circ(cx + 3, base - 48, 1.4);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx + 2, base - 45);
            ctx.lineTo(cx + 13, base - 44);
            ctx.lineTo(cx + 2, base - 42.5);
            ctx.closePath();
            fillOut("#ff7a2a", 1.2);
            rrect(cx - 9, base - 41, 18, 5, 2);
            fillOut("#e8433a", 1.5);
            ctx.fillStyle = "#e8433a";
            ctx.fillRect(cx - 9, base - 38, 5, 9);
            ctx.fillStyle = OUT;
            circ(cx, base - 30, 1.5);
            ctx.fill();
            circ(cx, base - 24, 1.5);
            ctx.fill();
            rrect(cx - 6, base - 59, 12, 8, 1.5);
            fillOut("#2b2233", 1.5);
            ctx.fillRect(cx - 9, base - 52, 18, 2.5);
            return true;
        }
        case 2: { // slalom kapısı: iki bayrak
            for (const [px, col] of [[x + 4, "#e8433a"], [x + 24, "#2f8fe0"]]) {
                ctx.fillStyle = OUT;
                ctx.fillRect(px - 1.5, base - 44, 3, 44);
                ctx.beginPath();
                ctx.moveTo(px + 1, base - 44);
                ctx.lineTo(px + (px < x + 10 ? 14 : -12), base - 38);
                ctx.lineTo(px + 1, base - 30);
                ctx.closePath();
                fillOut(col, 1.8);
            }
            ctx.fillStyle = "rgba(255,255,255,0.7)";
            ell(x + 15, base, 18, 3);
            ctx.fill();
            return true;
        }
        case 4: { // telesiyej koltuğu: halattan sarkar, sallanır
            const bottom = base - o.h, sw = Math.sin(g.time * 2.5 + x * 0.01) * 3, cx = x + o.w / 2;
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-50, base - 232);
            ctx.lineTo(viewW + 300, base - 232);
            ctx.stroke();
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, base - 232);
            ctx.lineTo(cx + sw, bottom - 34);
            ctx.stroke();
            ctx.save();
            ctx.translate(sw, 0);
            rrect(x, bottom - 36, o.w, 8, 3);
            fillOut("#3d4452", 2); // sırtlık
            rrect(x - 2, bottom - 10, o.w + 4, 10, 3);
            fillOut("#2f8fe0", 2.5); // oturak
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(x + 2, bottom - 30);
            ctx.lineTo(x + 2, bottom - 8);
            ctx.moveTo(x + o.w - 2, bottom - 30);
            ctx.lineTo(x + o.w - 2, bottom - 8);
            ctx.stroke();
            rrect(x + 8, bottom - 26, o.w - 16, 9, 3);
            fillOut("#ffd23a", 1.8);
            ctx.fillStyle = OUT;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("EĞİL!", o.w - 20, 8, "900");
            ctx.fillText("EĞİL!", cx, bottom - 21.3);
            ctx.restore();
            return true;
        }
        case 5: { // alçaktan geçen yamaç paraşütçüsü (Erciyes'te çok uçulur)
            const bottom = base - o.h, cx = x + o.w / 2, sw = Math.sin(g.time * 2 + o.seed) * 3;
            const wy = bottom - 128 + sw;
            // ipler
            ctx.strokeStyle = "rgba(43,34,51,0.7)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (const k of [-1, -0.5, 0.5, 1]) {
                ctx.moveTo(cx + k * 52, wy + 10 - Math.abs(k) * 2);
                ctx.lineTo(cx + k * 6, bottom - 30);
            }
            ctx.stroke();
            // kanat: renkli şeritli yay
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(cx - 62, wy + 12);
            ctx.quadraticCurveTo(cx, wy - 26, cx + 62, wy + 12);
            ctx.quadraticCurveTo(cx, wy - 8, cx - 62, wy + 12);
            ctx.closePath();
            ctx.clip();
            const cols = ["#e8433a", "#ffd23a", "#2f8fe0", "#7cf29a", "#e8433a", "#ffd23a"];
            for (let i = 0; i < 6; i++) {
                ctx.fillStyle = cols[(i + o.seed) % 6];
                ctx.fillRect(cx - 62 + i * 21, wy - 30, 21, 50);
            }
            ctx.restore();
            ctx.beginPath();
            ctx.moveTo(cx - 62, wy + 12);
            ctx.quadraticCurveTo(cx, wy - 26, cx + 62, wy + 12);
            ctx.quadraticCurveTo(cx, wy - 8, cx - 62, wy + 12);
            ctx.closePath();
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 2.5;
            ctx.stroke();
            // pilot: oturma koşum takımı, sallanan bacaklar
            const lg = Math.sin(g.time * 5 + o.seed) * 3;
            limbO([[cx - 2, bottom - 14], [cx - 10, bottom - 6], [cx - 12 + lg, bottom]], 4.5, "#2c3e50");
            limbO([[cx + 2, bottom - 14], [cx - 6, bottom - 5], [cx - 7 - lg, bottom]], 4.5, "#2c3e50");
            rrect(cx - 8, bottom - 34, 18, 22, 6);
            fillOut("#ff7a2a", 2.2);
            circ(cx + 1, bottom - 40, 7);
            fillOut("#f1c27d", 2);
            ctx.beginPath();
            ctx.arc(cx + 1, bottom - 41, 7.6, Math.PI * 0.95, Math.PI * 2.05);
            ctx.closePath();
            fillOut("#ffffff", 1.8);
            limbO([[cx + 6, bottom - 28], [cx + 6, bottom - 44]], 3.5, "#ff7a2a"); // ipleri tutan kol
            return true;
        }
        case 7: { // dağ kargaları: siyah, sarı gagalı (karda kolay görünür)
            const bottom = base - o.h;
            for (let i = 0; i < 7; i++) {
                const px = x + 10 + hash(o.seed + i) * (o.w - 20), py = bottom - 12 - hash(o.seed + i * 3 + 1) * 130;
                const flap = Math.sin(g.time * 16 + i * 1.7);
                ctx.save();
                ctx.translate(px, py);
                ctx.scale(1.4, 1.4);
                ctx.beginPath();
                ctx.moveTo(7, -1);
                ctx.lineTo(14, -4);
                ctx.lineTo(14, 3);
                ctx.closePath();
                fillOut("#1c1c24", 1.6);
                ell(0, 0, 9, 5.5);
                fillOut("#23232c", 2);
                circ(-8, -4, 4.2);
                fillOut("#2a2a34", 2);
                ctx.beginPath();
                ctx.moveTo(-11.5, -5);
                ctx.lineTo(-16, -3.2);
                ctx.lineTo(-11.5, -2.2);
                ctx.closePath();
                fillOut("#ffd23a", 1.2);
                ctx.fillStyle = "#fff";
                circ(-9, -5, 1.4);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-3, -2);
                ctx.quadraticCurveTo(2, -4 - 12 * flap, 9, -4 - 6 * flap);
                ctx.lineTo(6, 0);
                ctx.closePath();
                fillOut("#34343f", 1.8);
                ctx.strokeStyle = "#e8433a";
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(-1, 5);
                ctx.lineTo(-2, 8);
                ctx.moveTo(2, 5);
                ctx.lineTo(1, 8);
                ctx.stroke();
                ctx.restore();
            }
            return true;
        }
        case 9: { // buz sarkıtlı kaya çıkıntısı (yukarıdaki yarından sarkar)
            const bottom = base - o.h, ry = bottom - 26;
            ctx.beginPath();
            ctx.moveTo(x - 10, -300);
            ctx.lineTo(x - 12, ry - 60);
            ctx.quadraticCurveTo(x - 16, ry - 10, x - 2, ry);
            for (let i = 1; i <= 5; i++)
                ctx.lineTo(x - 2 + i * (o.w + 6) / 5, ry + (i % 2 ? 4 : -3));
            ctx.quadraticCurveTo(x + o.w + 14, ry - 20, x + o.w + 10, ry - 70);
            ctx.lineTo(x + o.w + 14, -300);
            ctx.closePath();
            fillOut("#8d8594", 2.5);
            ctx.fillStyle = "#7d7488";
            ctx.beginPath();
            ctx.moveTo(x + o.w * 0.55, -300);
            ctx.lineTo(x + o.w * 0.5, ry - 40);
            ctx.lineTo(x + o.w + 10, ry - 70);
            ctx.lineTo(x + o.w + 14, -300);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#6a6175";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 8, ry - 120);
            ctx.lineTo(x + 20, ry - 60);
            ctx.moveTo(x + o.w - 6, ry - 160);
            ctx.lineTo(x + o.w - 16, ry - 90);
            ctx.stroke();
            // kar pervazı
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(x + o.w / 2, ry - 2, o.w / 2 + 12, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            for (let i = 0; i < 7; i++) {
                const ix = x + i * o.w / 6, len = 12 + hash(o.seed + i) * 16;
                ctx.beginPath();
                ctx.moveTo(ix - 3.5, ry);
                ctx.lineTo(ix, ry + len);
                ctx.lineTo(ix + 3.5, ry);
                ctx.closePath();
                fillOut("#cfeaff", 1.4);
            }
            const dt2 = (g.time * 1.5 + o.seed * 0.1) % 1;
            ctx.fillStyle = "#8fd3ff";
            ell(x + o.w * 0.4, ry + 20 + dt2 * (o.h + 4), 1.6, 2.6);
            ctx.fill(); // damla
            return true;
        }
        case 10: { // Çemen Paşa'nın yuvarladığı at nalı Kayseri sucuğu
            const cx = x + o.w / 2, cy = base - 13;
            ctx.fillStyle = "rgba(255,255,255,0.8)";
            for (let i = 0; i < 3; i++) {
                circ(cx - 16 - i * 9, base - 3 - i * 2, 3 + i);
                ctx.fill();
            }
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-g.time * 14);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(0, 0, 9.5, 0.5, Math.PI * 2 - 0.5);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 9.5;
            ctx.stroke();
            ctx.strokeStyle = "#9b2a22";
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.fillStyle = "#f3e3d3";
            for (let i = 0; i < 7; i++) {
                const a = 0.8 + i * 0.75;
                circ(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 1.1);
                ctx.fill();
            }
            ctx.strokeStyle = "#d9c79a";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(Math.cos(0.5) * 9.5, Math.sin(0.5) * 9.5);
            ctx.lineTo(Math.cos(-0.5) * 9.5, Math.sin(-0.5) * 9.5);
            ctx.stroke();
            ctx.restore();
            return true;
        }
        case 6:
            drawSkier(x + o.w / 2, base, o.seed, true, true);
            return true;
    }
    return false;
}
/** Karşıdan inen ratrak (kar düzleme aracı): çatısına çıkılır */
function drawRatrak(tr) {
    const top = groundY - TRAIN_ROOF, bot = groundY;
    for (let c = 0; c < tr.cars; c++) {
        const x0 = tr.x + c * (CAR_LEN + 10);
        if (x0 > viewW + 40 || x0 + CAR_LEN < -40)
            continue;
        // paletler
        rrect(x0 + 24, bot - 30, CAR_LEN - 30, 30, 14);
        fillOut("#2f3138", 3);
        for (let i = 0; i < 6; i++) {
            circ(x0 + 44 + i * 46, bot - 15, 9);
            fillOut("#555b66", 2);
            circ(x0 + 44 + i * 46, bot - 15, 3);
            ctx.fillStyle = OUT;
            ctx.fill();
        }
        ctx.strokeStyle = "#555b66";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const to = (g.time * 120) % 12;
        for (let x = x0 + 30 + to; x < x0 + CAR_LEN - 10; x += 12) {
            ctx.moveTo(x, bot - 30);
            ctx.lineTo(x, bot - 26);
            ctx.moveTo(x, bot - 4);
            ctx.lineTo(x, bot);
        }
        ctx.stroke();
        // gövde
        rrect(x0 + 30, top + 30, CAR_LEN - 34, 42, 6);
        fillOut("#f07a1e", 3);
        // kabin (çatı = basılan yüzey)
        rrect(x0 + 44, top, CAR_LEN - 52, 36, 6);
        fillOut("#f28c34", 3);
        for (let i = 0; i < 4; i++) {
            rrect(x0 + 56 + i * 58, top + 7, 44, 22, 4);
            fillOut("#2d4b6e", 2);
            ctx.strokeStyle = "rgba(255,255,255,0.35)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x0 + 64 + i * 58, top + 25);
            ctx.lineTo(x0 + 74 + i * 58, top + 11);
            ctx.stroke();
        }
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText("ERCİYES RATRAK", 160, 13, "900");
        ctx.fillText("ERCİYES RATRAK", x0 + 30 + (CAR_LEN - 34) / 2, top + 52);
        // tepe lambası
        const on = Math.floor(g.time * 6 + c) % 2 === 0;
        rrect(x0 + CAR_LEN / 2 - 12, top - 8, 24, 9, 3);
        fillOut(on ? "#ffe15a" : "#c9a020", 2);
        if (on) {
            ctx.fillStyle = "rgba(255,225,90,0.25)";
            circ(x0 + CAR_LEN / 2, top - 4, 22);
            ctx.fill();
        }
        if (c === 0) {
            // ön kar bıçağı + farlar
            ctx.beginPath();
            ctx.moveTo(x0 + 28, top + 34);
            ctx.quadraticCurveTo(x0 - 4, top + 50, x0 + 2, bot - 2);
            ctx.lineTo(x0 + 28, bot - 2);
            ctx.closePath();
            fillOut("#9aa5b1", 3);
            ctx.strokeStyle = "#7d8894";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x0 + 10, top + 52);
            ctx.lineTo(x0 + 26, top + 52);
            ctx.moveTo(x0 + 6, top + 66);
            ctx.lineTo(x0 + 26, top + 66);
            ctx.stroke();
            const fl = Math.floor(g.time * 10) % 2 === 0;
            circ(x0 + 38, top + 40, 5);
            fillOut(fl ? "#fff7c2" : "#ffd23a", 2);
            ctx.fillStyle = "rgba(255, 236, 150, 0.16)";
            ctx.beginPath();
            ctx.moveTo(x0 + 34, top + 36);
            ctx.lineTo(x0 - 240, top - 10);
            ctx.lineTo(x0 - 240, groundY + 4);
            ctx.lineTo(x0 + 34, top + 46);
            ctx.closePath();
            ctx.fill();
            // önünde kar yığını
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(x0 + 4, bot - 4, 14, 8, 0, Math.PI, 0);
            ctx.fill();
        }
        else {
            ctx.fillStyle = "#333842";
            ctx.fillRect(x0 - 12, top + 50, 14, 10);
        }
    }
    // arkadan savrulan kar
    if (Math.random() < 0.6)
        burst(tr.x + tr.len, groundY - 10, 1, { colors: ["#ffffff", "#e6f0ff"], speed: 80, up: 1, kind: 0, life: 0.6, grav: 200, vx: 60 });
}
// ---------- Çemen Paşa: dev Kayseri pastırması ----------
function pastirmaPath(cx, cy, w, h) {
    // hafif yamuk, köşeleri yuvarlak dilim
    const t = cy - h, b = cy + h;
    ctx.beginPath();
    ctx.moveTo(cx - w + 14, t + 4);
    ctx.quadraticCurveTo(cx, t - 8, cx + w - 12, t);
    ctx.quadraticCurveTo(cx + w + 2, t + 4, cx + w + 2, t + 22);
    ctx.quadraticCurveTo(cx + w + 8, cy, cx + w, b - 20);
    ctx.quadraticCurveTo(cx + w - 2, b, cx + w - 22, b);
    ctx.quadraticCurveTo(cx, b + 6, cx - w + 18, b - 2);
    ctx.quadraticCurveTo(cx - w - 4, b - 4, cx - w - 4, b - 26);
    ctx.quadraticCurveTo(cx - w - 10, cy, cx - w, t + 24);
    ctx.quadraticCurveTo(cx - w, t + 6, cx - w + 14, t + 4);
    ctx.closePath();
}
function drawCemenArm(x, y, ang, len = 30) {
    const ex = x + Math.sin(ang) * len, ey = y + Math.cos(ang) * len;
    limbO([[x, y], [ex, ey]], 9, "#a8341f");
    circ(ex, ey, 8.5);
    fillOut("#b9462a", 2.5);
    ell(ex + Math.sin(ang) * 6, ey + Math.cos(ang) * 6 - 2, 3, 4, ang);
    fillOut("#b9462a", 1.8);
}
/** mode: 0 kovalama, 1 sucuk fırlatmaya hazırlanma, 2 yakalayıp başının üstüne kaldırma */
function drawCemen(cx, footY, t, danger, mode = 0) {
    const w = 52, h = 78;
    const bob = mode === 2 ? Math.abs(Math.sin(t * 14)) * 4 : Math.abs(Math.sin(t * 9)) * 6;
    const cy = footY - h - 22 - bob;
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ell(cx + 4, footY + 1, 50, 6);
    ctx.fill();
    // bacaklar + yemeni
    const ls = Math.sin(t * 12) * 10;
    limbO([[cx - 18, cy + h - 12], [cx - 18 + ls, footY - 6]], 10, "#8e2a1a");
    limbO([[cx + 18, cy + h - 12], [cx + 18 - ls, footY - 6]], 10, "#a8341f");
    for (const [fx, col] of [[cx - 12 + ls, "#3d2a1a"], [cx + 24 - ls, "#55391f"]]) {
        ctx.beginPath();
        ctx.moveTo(fx - 13, footY - 1);
        ctx.quadraticCurveTo(fx - 13, footY - 12, fx - 2, footY - 12);
        ctx.quadraticCurveTo(fx + 14, footY - 10, fx + 16, footY - 3);
        ctx.quadraticCurveTo(fx + 18, footY + 1, fx + 12, footY - 1);
        ctx.closePath();
        fillOut(col, 2.5);
    }
    // arka kol
    const arm = Math.sin(t * 10);
    if (mode === 1) {
        drawCemenArm(cx - w + 10, cy - 4, Math.PI + 0.9, 36);
        const hx = cx - w + 10 + Math.sin(Math.PI + 0.9) * 36, hy = cy - 4 + Math.cos(Math.PI + 0.9) * 36;
        ctx.beginPath();
        ctx.arc(hx - 4, hy - 10, 9, 0.5, Math.PI * 2 - 0.5);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.strokeStyle = "#9b2a22";
        ctx.lineWidth = 5.5;
        ctx.stroke();
    }
    else if (mode === 2) {
        limbO([[cx - w + 12, cy - 10], [cx - 34, cy - h - 18]], 9, "#a8341f");
        circ(cx - 34, cy - h - 18, 8.5);
        fillOut("#b9462a", 2.5);
    }
    else
        drawCemenArm(cx - w + 10, cy - 4, -1.9 - arm * 0.6);
    // asma ipi (pastırma iple asılır)
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - h + 2);
    ctx.quadraticCurveTo(cx - 4, cy - h - 30, cx + 6, cy - h - 22);
    ctx.quadraticCurveTo(cx + 14, cy - h - 12, cx + 6, cy - h + 1);
    ctx.stroke();
    ctx.strokeStyle = "#e6d4a0";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // gövde: dış çemen kabuğu
    pastirmaPath(cx, cy, w, h);
    ctx.fillStyle = "#b5422a";
    ctx.fill();
    ctx.save();
    pastirmaPath(cx, cy, w, h);
    ctx.clip();
    ctx.fillStyle = "#8e2a1a";
    ell(cx - 40, cy + 40, w, h * 0.9, 0.3);
    ctx.fill();
    // iç kesit: koyu kırmızı et + beyaz yağ damarları
    pastirmaPath(cx + 3, cy + 2, w - 9, h - 9);
    ctx.fillStyle = "#9b2228";
    ctx.fill();
    ctx.strokeStyle = "rgba(243, 227, 211, 0.75)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 40, cy - h + 18);
    ctx.quadraticCurveTo(cx, cy - h + 8, cx + 40, cy - h + 20); // üstte yağ şeridi
    ctx.moveTo(cx - 36, cy + 30);
    ctx.quadraticCurveTo(cx - 10, cy + 22, cx + 6, cy + 40);
    ctx.moveTo(cx + 14, cy + 52);
    ctx.quadraticCurveTo(cx + 30, cy + 44, cx + 42, cy + 56);
    ctx.moveTo(cx - 40, cy - 6);
    ctx.quadraticCurveTo(cx - 30, cy - 2, cx - 26, cy + 8);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ell(cx - 18, cy - 46, 16, 26, -0.3);
    ctx.fill();
    // çemen tanecikleri
    ctx.fillStyle = "#d2693a";
    for (let i = 0; i < 26; i++) {
        const a = i * 0.24 * Math.PI, r = 0.93 + 0.05 * hash(i);
        circ(cx + Math.cos(a) * w * r, cy + Math.sin(a) * h * r, 1.6);
        ctx.fill();
    }
    ctx.restore();
    pastirmaPath(cx, cy, w, h);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Yüz
    const ey = cy - 30, focus = 3 + danger * 2;
    parisEyes = [cx + 8, cx + 34, ey];
    for (const ex of [cx + 8, cx + 34]) {
        if (mode === 2) {
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(ex, ey + 4, 8, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
            continue;
        }
        ell(ex, ey, 11, 13);
        fillOut("#fff", 2.5);
        ctx.fillStyle = OUT;
        circ(ex + focus, ey + 2, 5.2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        circ(ex + focus + 2, ey - 0.5, 1.7);
        ctx.fill();
    }
    // gür kaşlar
    limbO([[cx - 5, ey - 20], [cx + 18, ey - 13]], 6, "#2b1a14");
    limbO([[cx + 47, ey - 20], [cx + 24, ey - 13]], 6, "#2b1a14");
    // ağız (bıyığın altında)
    const open = mode === 2 ? 14 + Math.abs(Math.sin(t * 14)) * 5 : 3 + danger * 12;
    ell(cx + 21, cy + 12, 14, open);
    fillOut("#4a0f0c", 2.5);
    if (danger > 0.35 || mode === 2) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(cx + 13, cy + 12 - open + 1.5, 6, 5);
        ctx.fillRect(cx + 23, cy + 12 - open + 1.5, 6, 5);
    }
    // kocaman Kayseri bıyığı (uçları kıvrık)
    const mw = Math.sin(t * 9) * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 21, cy - 4);
    ctx.bezierCurveTo(cx + 34, cy - 12, cx + 50, cy - 4, cx + 52, cy + 6 + mw);
    ctx.bezierCurveTo(cx + 58, cy + 2, cx + 60, cy - 6, cx + 56, cy - 10);
    ctx.bezierCurveTo(cx + 64, cy - 4, cx + 62, cy + 12, cx + 50, cy + 12);
    ctx.bezierCurveTo(cx + 40, cy + 12, cx + 30, cy + 4, cx + 21, cy + 4);
    ctx.bezierCurveTo(cx + 12, cy + 4, cx + 2, cy + 12, cx - 8, cy + 12);
    ctx.bezierCurveTo(cx - 20, cy + 12, cx - 22, cy - 4, cx - 14, cy - 10);
    ctx.bezierCurveTo(cx - 18, cy - 6, cx - 16, cy + 2, cx - 10, cy + 6 - mw);
    ctx.bezierCurveTo(cx - 8, cy - 4, cx + 8, cy - 12, cx + 21, cy - 4);
    ctx.closePath();
    fillOut("#2b1a14", 2);
    // yanaklar
    ctx.fillStyle = "rgba(255, 140, 110, 0.35)";
    ell(cx - 6, cy - 10, 6, 4);
    ctx.fill();
    ell(cx + 48, cy - 10, 6, 4);
    ctx.fill();
    // ön kol
    if (mode === 2) {
        limbO([[cx + w - 10, cy - 4], [cx + 36, cy - h - 18]], 9, "#a8341f");
        circ(cx + 36, cy - h - 18, 8.5);
        fillOut("#b9462a", 2.5);
    }
    else
        drawCemenArm(cx + w - 8, cy + 18, 1.55 + arm * 0.6 - danger * 0.3);
    if (mode === 1)
        speech(cx + 92, cy - h + 2, "Al sucuk!");
    if (mode === 2 || hideNames)
        return;
    font(14, "900");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ty = cy - h - 40;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    rrect(cx - 46, ty - 11, 92, 22, 8);
    ctx.fill();
    ctx.fillStyle = "#ffcf6e";
    ctx.fillText("Çemen Paşa", cx, ty + 1);
}
function drawChaser(cx, footY, t, danger, mode = 0) {
    if (g.level >= 4)
        [drawSimit, drawTesti, drawLahmacun, drawCrowd][g.level - 4](cx, footY, t, danger, mode);
    else if (g.level === 3)
        drawHamsi(cx, footY, t, danger, mode);
    else if (g.level === 2)
        drawCemen(cx, footY, t, danger, mode);
    else
        drawParis(cx, footY, t, danger, mode);
}
/** Zirve: taş yığını, Türk bayrağı, tabela */
function drawSummit(x) {
    if (x > viewW + 300)
        return;
    ctx.beginPath();
    ctx.moveTo(x - 10, groundY + 2);
    ctx.quadraticCurveTo(x + 150, groundY - 70, x + 400, groundY - 30);
    ctx.lineTo(x + 400, groundY + 2);
    ctx.closePath();
    fillOut("#ffffff", 2.5);
    // taş yığını
    const cx = x + 150, by = groundY - 44;
    for (const [dx, dy, r] of [[-22, 0, 16], [4, 2, 18], [28, 0, 14], [-10, -22, 14], [14, -22, 13], [2, -40, 11]]) {
        ell(cx + dx, by + dy, r, r * 0.75);
        fillOut("#8d8594", 2.2);
    }
    ctx.fillStyle = "#ffffff";
    ell(cx + 2, by - 48, 10, 4);
    ctx.fill();
    // bayrak
    ctx.fillStyle = OUT;
    ctx.fillRect(cx - 1.5, by - 150, 3, 110);
    const wv = Math.sin(g.time * 6);
    ctx.beginPath();
    ctx.moveTo(cx + 1, by - 150);
    ctx.quadraticCurveTo(cx + 30, by - 156 + wv * 4, cx + 62, by - 148);
    ctx.lineTo(cx + 62, by - 108);
    ctx.quadraticCurveTo(cx + 30, by - 116 + wv * 4, cx + 1, by - 110);
    ctx.closePath();
    fillOut("#e30a17", 2);
    ctx.fillStyle = "#fff";
    circ(cx + 25, by - 129, 10);
    ctx.fill();
    ctx.fillStyle = "#e30a17";
    circ(cx + 28, by - 129, 8);
    ctx.fill();
    ctx.fillStyle = "#fff";
    star(cx + 39, by - 129, 5, -Math.PI / 2);
    // tabela
    const sx = x + 230, sy = groundY - 120;
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(sx + 40, sy + 30, 8, 80);
    rrect(sx - 10, sy - 14, 110, 50, 6);
    fillOut("#7a4a26", 2.5);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText("ERCİYES", 96, 16, "900");
    ctx.fillText("ERCİYES", sx + 45, sy);
    fitText("3.917 m", 96, 15, "900");
    ctx.fillText("3.917 m", sx + 45, sy + 20);
}
/** Hafif kar yağışı (2. bölümde hep) */
function drawSnowfall(n, speed, alpha) {
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    const W = viewW + 80, Hh = viewH + 40;
    for (let i = 0; i < n; i++) {
        const sp = 0.6 + hash(i + 3) * 0.8;
        const x = ((hash(i) * W - g.time * (40 + 60 * sp) * speed - g.bgOff * 0.4 * sp) % W + W) % W - 40;
        const y = ((hash(i + 50) * Hh + g.time * (35 + 40 * sp) * speed) % Hh) - 20;
        circ(x, y, 1 + sp * 1.4);
        ctx.fill();
    }
}
/** Tipi: beyaz perde, yalnızca koşucunun çevresi görünür */
function drawBlizzard() {
    const L = darkLevel();
    if (L <= 0)
        return;
    const fx = runnerX + 70, fy = groundY - g.runY - 40;
    const gr = ctx.createRadialGradient(fx, fy, 40, fx, fy, 260);
    gr.addColorStop(0, `rgba(236, 242, 250, ${L * 0.05})`);
    gr.addColorStop(0.45, `rgba(236, 242, 250, ${L * 0.6})`);
    gr.addColorStop(1, `rgba(236, 242, 250, ${L * 0.97})`);
    ctx.fillStyle = gr;
    ctx.fillRect(-50, -50, viewW + 100, viewH + 100);
    // savrulan kar çizgileri
    ctx.strokeStyle = `rgba(255,255,255,${0.8 * L})`;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
        const x = ((hash(i) * (viewW + 200) - g.time * 900 * (0.7 + hash(i + 9) * 0.6)) % (viewW + 200) + viewW + 200) % (viewW + 200) - 100;
        const y = ((hash(i + 30) * viewH + g.time * 160) % viewH);
        ctx.moveTo(x, y);
        ctx.lineTo(x + 26, y - 6);
    }
    ctx.stroke();
}
// =====================================================================
// ---------- 3. bölüm: Karadeniz (Rize, Trabzon) ----------
// Çay bahçeleri, yaylalar, sis; dünya denize doğru hafif yokuş aşağı eğik.
// =====================================================================
const KSKY = [
    { top: "#86b2d4", bot: "#e3edf1", far: "#8fb0b4", far2: "#6f9a92", hill: "#4f9e4c", hill2: "#3f8b40", row: "#2c6e31", path: "#8a6a44", pathD: "#6e5233", grass: "#5aa64a", sea: "#2f74a8", seaL: "#6fb0d8", cloud: "rgba(255,255,255,0.85)" },
    { top: "#4a4a8c", bot: "#f2a878", far: "#8a7a92", far2: "#6f6a7c", hill: "#5a7f44", hill2: "#4a6f3a", row: "#2f5228", path: "#7a5a40", pathD: "#5e4430", grass: "#5f8a40", sea: "#4a5a8c", seaL: "#f2a878", cloud: "rgba(255,200,170,0.7)" },
    { top: "#0a1028", bot: "#24325a", far: "#2a3550", far2: "#223044", hill: "#1f3a2a", hill2: "#193222", row: "#102418", path: "#3e3226", pathD: "#2e251c", grass: "#22402a", sea: "#16284a", seaL: "#3a5a8a", cloud: "rgba(120,140,180,0.25)" },
];
/** Düz katman: bulutlu gök, sisli sıradağlar, ilerledikçe büyüyen deniz */
function drawKaradenizSky() {
    const P = KSKY[g.sky];
    const sk = ctx.createLinearGradient(0, 0, 0, groundY);
    sk.addColorStop(0, P.top);
    sk.addColorStop(1, P.bot);
    ctx.fillStyle = sk;
    ctx.fillRect(-200, -200, viewW + 400, viewH + 400);
    if (g.sky === 2) {
        ctx.fillStyle = "#fff";
        for (let i = 0; i < 40; i++)
            ctx.fillRect(hash(i) * viewW, hash(i + 99) * (groundY - 160), 1.5, 1.5);
    }
    const sunX = viewW * 0.8;
    ctx.fillStyle = g.sky === 2 ? "#f4f1dc" : g.sky === 1 ? "#ffb27a" : "rgba(255,250,220,0.8)";
    circ(sunX, g.sky === 1 ? groundY - 130 : 60, g.sky === 2 ? 15 : 24);
    ctx.fill();
    // çok bulut (Karadeniz!)
    ctx.fillStyle = P.cloud;
    const off = g.bgOff;
    for (let i = -1; i < viewW / 220 + 2; i++) {
        const idx = Math.floor((off * 0.03) / 220) + i;
        const cx = i * 220 - ((off * 0.03) % 220) + hash(idx) * 80, cy = 30 + hash(idx + 7) * 70;
        ell(cx, cy, 44, 13);
        ctx.fill();
        ell(cx + 26, cy - 9, 28, 14);
        ctx.fill();
        ell(cx - 24, cy - 6, 24, 11);
        ctx.fill();
    }
    // sisli sıradağlar
    const s = sea01();
    for (const [par, base, amp, col, a] of [[0.02, 150, 60, P.far, 0.75], [0.05, 110, 50, P.far2, 0.9]]) {
        ctx.globalAlpha = a;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-20, groundY);
        const o = off * par, hh = (1 - s * 0.55);
        for (let x = -20; x <= viewW + 20; x += 14)
            ctx.lineTo(x, groundY - (base + amp * Math.sin((x + o) * 0.009) + amp * 0.5 * Math.sin((x + o) * 0.023 + 2)) * hh);
        ctx.lineTo(viewW + 20, groundY);
        ctx.closePath();
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    // deniz: sahile yaklaştıkça büyür
    const top = groundY - 26 - 70 * s;
    ctx.fillStyle = P.sea;
    ctx.fillRect(-20, top, viewW + 40, groundY - top + 200);
    ctx.strokeStyle = P.seaL;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
        const y = top + 4 + hash(i + 5) * (groundY - top);
        const x = ((hash(i) * viewW - g.time * 8) % viewW + viewW) % viewW;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 18, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
}
/** Eğik katman: çay teraslı tepeler, ahşap evler, vargel telleri, sis, yol */
function drawTeaWorld(off) {
    const P = KSKY[g.sky];
    const L = -viewW, R = viewW * 2;
    for (const [par, base, amp, col] of [[0.2, 90, 40, P.hill2], [0.35, 50, 32, P.hill]]) {
        const o = off * par;
        const yAt = (x) => groundY - base - amp * (0.5 + 0.5 * Math.sin((x + o) * 0.006)) - amp * 0.35 * Math.sin((x + o) * 0.017 + 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(L, groundY + 10);
        for (let x = L; x <= R; x += 16)
            ctx.lineTo(x, yAt(x));
        ctx.lineTo(R, groundY + 10);
        ctx.closePath();
        ctx.fill();
        // çay sıraları: tepeyi saran yuvarlak çalı çizgileri
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = P.row;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        for (let k = 1; k < 9; k++) {
            ctx.moveTo(L, yAt(L) + k * 11);
            for (let x = L; x <= R; x += 24)
                ctx.lineTo(x, yAt(x) + k * 11);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        // tepelerdeki ahşap evler
        if (par > 0.3) {
            const HG = 330;
            for (let i = Math.floor((o + L) / HG); i <= Math.floor((o + R) / HG); i++) {
                if (hash(i * 5 + 2) < 0.45)
                    continue;
                const hx = i * HG - o + hash(i) * 120, hy = yAt(hx) + 8;
                ctx.fillStyle = g.sky === 2 ? "#4a4038" : "#f0e6d6";
                ctx.fillRect(hx - 14, hy - 20, 28, 20);
                ctx.fillStyle = g.sky === 2 ? "#2a2a34" : "#7d8794";
                ctx.beginPath();
                ctx.moveTo(hx - 18, hy - 20);
                ctx.lineTo(hx, hy - 32);
                ctx.lineTo(hx + 18, hy - 20);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = g.sky === 2 ? "#ffd678" : "#6b4a2a";
                ctx.fillRect(hx - 8, hy - 14, 5, 6);
                ctx.fillRect(hx + 3, hy - 14, 5, 6);
            }
        }
    }
    // vargel telleri: tepeden aşağı çay taşıyan kasalar
    const VG = 700, vo = off * 0.55;
    for (let i = Math.floor((vo + L) / VG); i <= Math.floor((vo + R) / VG); i++) {
        const x = i * VG - vo;
        const x1 = x + 260, y0 = groundY - 230, y1 = groundY - 40;
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        const k = ((g.time * 0.15 + hash(i)) % 1);
        const bx = x + (x1 - x) * k, by = y0 + (y1 - y0) * k;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, by + 10);
        ctx.stroke();
        ctx.fillStyle = "#8a939c";
        ctx.fillRect(bx - 7, by + 10, 14, 10);
        ctx.fillStyle = P.grass;
        ctx.fillRect(bx - 6, by + 8, 12, 3);
    }
    // sürüklenen sis bantları
    for (let i = 0; i < 3; i++) {
        const y = groundY - 90 - i * 45, x = ((i * 300 - off * (0.15 + i * 0.05) - g.time * 10) % (viewW + 600) + viewW + 600) % (viewW + 600) - 300;
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ell(x, y, 220, 16);
        ctx.fill();
        ell(x + 140, y + 8, 160, 12);
        ctx.fill();
    }
    // yolun ardında çay çalıları
    const NB = 38, no = off * 0.9;
    for (let i = Math.floor((no + L) / NB); i <= Math.floor((no + R) / NB); i++) {
        const x = i * NB - no;
        ell(x, groundY - 10, 22, 14);
        ctx.fillStyle = i % 2 ? P.hill2 : P.row;
        ctx.fill();
        ctx.fillStyle = "rgba(160,220,120,0.35)";
        ell(x - 6, groundY - 18, 8, 4);
        ctx.fill();
    }
    // toprak yol + çimen kenarı + su birikintileri
    ctx.fillStyle = P.path;
    ctx.fillRect(L, groundY, R - L, viewH + 400);
    ctx.fillStyle = P.pathD;
    ctx.fillRect(L, groundY + 26, R - L, viewH + 400);
    ctx.fillStyle = P.grass;
    ctx.fillRect(L, groundY - 2, R - L, 6);
    const PO = 260, po = off % PO;
    for (let x = L - po; x < R; x += PO) {
        ctx.fillStyle = "rgba(160,200,230,0.5)";
        ell(x + 40, groundY + 13, 26, 3.5);
        ctx.fill();
        ctx.fillStyle = P.pathD;
        ctx.fillRect(x + 150, groundY + 8, 6, 3);
        ctx.fillRect(x + 190, groundY + 18, 8, 3);
    }
}
// ---------- Karadeniz insanları ----------
const YAZMA = ["#e8433a", "#ffd23a", "#7cf29a", "#e85d75", "#2f8fe0", "#ff7a2a"];
/** Sırtında çay sepeti olan teyze: yazma, şalvar/keşan. walking: sola yürür */
function drawTeyze(cx, footY, seed, walking, faceLeft) {
    const s = walking ? Math.sin(g.time * 8 + seed) : 0;
    const yaz = YAZMA[seed % YAZMA.length];
    ctx.save();
    ctx.translate(cx, footY);
    if (faceLeft)
        ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ell(0, 0, 14, 3);
    ctx.fill();
    limbO([[-3, -18], [-3 - s * 6, -3]], 5, "#30343f");
    limbO([[3, -18], [3 + s * 6, -3]], 5, "#30343f");
    // çizgili keşan etek
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.lineTo(-8, -34);
    ctx.lineTo(9, -34);
    ctx.lineTo(12, -6);
    ctx.closePath();
    fillOut("#c0392b", 2.2);
    ctx.fillStyle = "#1c1c24";
    for (let k = -7; k < 10; k += 5)
        ctx.fillRect(k, -33, 1.6, 26);
    // sırtta konik sepet, içi çay yaprağı dolu
    ctx.beginPath();
    ctx.moveTo(-24, -58);
    ctx.lineTo(-6, -58);
    ctx.lineTo(-10, -28);
    ctx.lineTo(-18, -28);
    ctx.closePath();
    fillOut("#b98a4a", 2);
    ctx.strokeStyle = "#8a6230";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let y = -54; y < -30; y += 5) {
        ctx.moveTo(-23, y);
        ctx.lineTo(-7, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#4f9e4c";
    ell(-15, -59, 10, 4);
    ctx.fill();
    ctx.fillStyle = "#6cc75a";
    ell(-18, -61, 4, 2);
    ctx.fill();
    rrect(-8, -50, 16, 20, 5);
    fillOut("#3a6aa0", 2);
    limbO([[-4, -46], [-10, -38]], 4, "#3a6aa0");
    // baş + yazma
    circ(1, -55, 7.5);
    fillOut("#e0ac69", 2);
    ctx.beginPath();
    ctx.moveTo(-8, -50);
    ctx.quadraticCurveTo(-9, -66, 1, -65);
    ctx.quadraticCurveTo(10, -65, 8, -57);
    ctx.lineTo(4, -60);
    ctx.quadraticCurveTo(-3, -58, -5, -46);
    ctx.closePath();
    fillOut(yaz, 1.8);
    ctx.fillStyle = "#fff";
    circ(-2, -61, 1.2);
    ctx.fill();
    circ(3, -63, 1.2);
    ctx.fill();
    ctx.fillStyle = OUT;
    circ(5, -55, 1.2);
    ctx.fill();
    limbO([[3, -46], [9, -40], [12, -44]], 4, "#3a6aa0");
    ctx.restore();
}
/** Kasketli amca (dinlenme noktasında bekler) */
function drawAmca(cx, footY, seed, faceLeft) {
    ctx.save();
    ctx.translate(cx, footY);
    if (faceLeft)
        ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ell(0, 0, 13, 3);
    ctx.fill();
    limbO([[-3, -25], [-3, -3]], 5, "#3d3d48");
    limbO([[3, -25], [3, -3]], 5, "#3d3d48");
    rrect(-9, -48, 18, 25, 6);
    fillOut(["#6b4a2a", "#4a5568", "#2c3e50"][seed % 3], 2.2);
    circ(1, -55, 7.5);
    fillOut("#e0ac69", 2);
    ctx.beginPath();
    ctx.ellipse(0, -60, 9, 4, 0, Math.PI, 0);
    ctx.closePath();
    fillOut("#3a3a44", 1.8);
    ctx.fillStyle = "#3a3a44";
    ctx.fillRect(0, -61, 13, 3);
    ctx.fillStyle = OUT;
    circ(5, -55, 1.2);
    ctx.fill();
    ctx.fillStyle = "#2b1a14";
    ctx.fillRect(2, -52, 8, 2.2); // bıyık
    limbO([[3, -44], [10, -38], [13, -41]], 4, "#6b4a2a");
    rrect(11, -45, 5, 7, 1);
    fillOut("#fff7e6", 1.2);
    ctx.fillStyle = "#b5422a";
    ctx.fillRect(11.6, -42, 3.8, 3.5); // ince belli çay bardağı
    ctx.restore();
}
/** Dinlenme noktası: Karadeniz evi, çay ocağı, kahverengi turizm tabelası, afişler */
const ADS3 = [
    { title: "RİZE ÇAYI", sub: "Demli olsun!", bg: "#2e9e5b", fg: "#fff", icon: 11 },
    { title: "HAMSİ TAVA", sub: "Bugün menüde yok!", bg: "#e9f4ff", fg: "#1d3f80", icon: 12 },
    { title: "KUYMAK", sub: "Uzar da uzar!", bg: "#ffcf6e", fg: "#5a3410", icon: 13 },
    { title: "MISIR EKMEĞİ", sub: "Hamsiyle iyi gider", bg: "#f5e6c8", fg: "#5a3410", icon: 14 },
    { title: "ANZER BALI", sub: "Arılar kızgın!", bg: "#c98a1e", fg: "#fff", icon: 15 },
    { title: "KEMENÇE KURSU", sub: "Horona hazır mısın?", bg: "#7a1f1f", fg: "#ffe08a", icon: 16 },
];
function drawPosterIcon3(icon, cx, cy) {
    switch (icon) {
        case 11: // ince belli çay bardağı + tabak
            ell(cx, cy + 15, 16, 4);
            fillOut("#ffffff", 1.8);
            ctx.beginPath();
            ctx.moveTo(cx - 9, cy - 14);
            ctx.quadraticCurveTo(cx - 3, cy, cx - 8, cy + 13);
            ctx.lineTo(cx + 8, cy + 13);
            ctx.quadraticCurveTo(cx + 3, cy, cx + 9, cy - 14);
            ctx.closePath();
            fillOut("rgba(255,255,255,0.9)", 2);
            ctx.fillStyle = "#b5422a";
            ctx.beginPath();
            ctx.moveTo(cx - 7, cy - 8);
            ctx.quadraticCurveTo(cx - 3, cy, cx - 7, cy + 12);
            ctx.lineTo(cx + 7, cy + 12);
            ctx.quadraticCurveTo(cx + 3, cy, cx + 7, cy - 8);
            ctx.closePath();
            ctx.fill();
            break;
        case 12: // balık
            ell(cx, cy, 18, 7);
            fillOut("#9fc3d6", 2);
            ctx.beginPath();
            ctx.moveTo(cx + 16, cy);
            ctx.lineTo(cx + 26, cy - 8);
            ctx.lineTo(cx + 26, cy + 8);
            ctx.closePath();
            fillOut("#6f9fbf", 1.8);
            ctx.fillStyle = OUT;
            circ(cx - 10, cy - 2, 1.8);
            ctx.fill();
            break;
        case 13: // kuymak tavası
            limbO([[cx + 14, cy + 2], [cx + 30, cy - 6]], 4, "#2b2233");
            ell(cx, cy + 4, 18, 9);
            fillOut("#3a3a44", 2);
            ell(cx, cy + 2, 14, 6);
            ctx.fillStyle = "#ffd23a";
            ctx.fill();
            ctx.fillStyle = "#fff3b0";
            ell(cx - 4, cy, 5, 2);
            ctx.fill();
            break;
        case 14: // mısır ekmeği
            ell(cx, cy + 4, 20, 12);
            fillOut("#f2c14e", 2);
            ctx.fillStyle = "#c98a1e";
            for (let k = 0; k < 6; k++) {
                circ(cx - 12 + k * 5, cy + 2 + (k % 2) * 4, 1.4);
                ctx.fill();
            }
            break;
        case 15: // bal kavanozu
            rrect(cx - 12, cy - 10, 24, 26, 5);
            fillOut("#ffb347", 2);
            rrect(cx - 13, cy - 16, 26, 7, 2);
            fillOut("#c0392b", 1.8);
            ctx.fillStyle = "#fff";
            ctx.fillRect(cx - 7, cy - 2, 14, 8);
            break;
        default: // kemençe
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-0.3);
            ell(0, 6, 9, 14);
            fillOut("#8a4a22", 2);
            ctx.fillStyle = "#5a2a10";
            ctx.fillRect(-2, -26, 4, 22);
            ctx.fillRect(-4, -30, 8, 5);
            ctx.restore();
            limbO([[cx - 18, cy - 14], [cx + 18, cy + 10]], 2, "#d9c79a");
    }
}
function drawCheckpoint3(st) {
    const x0 = st.x, x1 = st.x + st.len;
    if (x1 < -200 || x0 > viewW + 200)
        return;
    const durak = KARADENIZ[st.idx];
    for (const hx of [x0 + 120, x0 + 900]) {
        if (hx > viewW + 300 || hx + 380 < -200)
            continue;
        const top = groundY - 160, mid = groundY - 60;
        // taş zemin kat
        ctx.fillStyle = "#9a9a96";
        ctx.fillRect(hx, mid, 380, 60);
        ctx.strokeStyle = "#7a7a76";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let y = mid + 15; y < groundY; y += 15) {
            ctx.moveTo(hx, y);
            ctx.lineTo(hx + 380, y);
        }
        for (let r = 0; r < 4; r++)
            for (let x = hx + (r % 2) * 20; x < hx + 380; x += 40) {
                ctx.moveTo(x, mid + r * 15);
                ctx.lineTo(x, mid + r * 15 + 15);
            }
        ctx.stroke();
        // ahşap üst kat: göz dolma çatkı
        ctx.fillStyle = "#e8d6b8";
        ctx.fillRect(hx, top, 380, 100);
        ctx.strokeStyle = "#6b4a2a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = hx; x <= hx + 380; x += 47.5) {
            ctx.moveTo(x, top);
            ctx.lineTo(x, mid);
        }
        ctx.moveTo(hx, top + 50);
        ctx.lineTo(hx + 380, top + 50);
        for (let x = hx; x < hx + 380; x += 95) {
            ctx.moveTo(x, top);
            ctx.lineTo(x + 47.5, top + 50);
            ctx.moveTo(x + 47.5, top + 50);
            ctx.lineTo(x + 95, mid);
        }
        ctx.stroke();
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(hx, top, 380, 160);
        // geniş saçaklı sac çatı
        ctx.beginPath();
        ctx.moveTo(hx - 34, top + 6);
        ctx.lineTo(hx + 30, top - 50);
        ctx.lineTo(hx + 350, top - 50);
        ctx.lineTo(hx + 414, top + 6);
        ctx.closePath();
        fillOut("#6f7c8a", 2.5);
        ctx.strokeStyle = "#5a6672";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = hx - 20; x < hx + 400; x += 14) {
            ctx.moveTo(x, top + 4);
            ctx.lineTo(x + 20, top - 48);
        }
        ctx.stroke();
        // pencereler
        for (const wx of [hx + 20, hx + 320]) {
            rrect(wx, top + 12, 40, 30, 2);
            fillOut(g.sky === 2 ? "#ffd678" : "#a8d4f0", 2.5);
            ctx.fillStyle = "#fff";
            ctx.fillRect(wx + 18.5, top + 12, 3, 30);
        }
        drawPoster(hx + 134, top + 4, 112, 92, st.idx * 3 + (hx > x0 + 500 ? 1 : 0));
    }
    // çay ocağı: masa, semaver, ince belli bardaklar
    for (const cx of [x0 + 640, x0 + 1420]) {
        if (cx < -100 || cx > viewW + 100)
            continue;
        rrect(cx - 40, groundY - 34, 80, 7, 2);
        fillOut("#8a5a32", 2);
        ctx.fillStyle = "#6b4a2a";
        ctx.fillRect(cx - 34, groundY - 28, 5, 28);
        ctx.fillRect(cx + 29, groundY - 28, 5, 28);
        // semaver
        rrect(cx - 26, groundY - 72, 26, 38, 8);
        fillOut("#d9a441", 2.2);
        rrect(cx - 21, groundY - 82, 16, 10, 3);
        fillOut("#d9a441", 2);
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(cx - 21, groundY - 68, 4, 26);
        const st2 = (g.time * 0.8) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - st2)})`;
        circ(cx - 13, groundY - 88 - st2 * 20, 3 + st2 * 4);
        ctx.fill();
        for (const bx of [cx + 8, cx + 20]) {
            rrect(bx, groundY - 46, 7, 11, 2);
            fillOut("rgba(255,255,255,0.9)", 1.3);
            ctx.fillStyle = "#b5422a";
            ctx.fillRect(bx + 1, groundY - 42, 5, 6);
        }
    }
    // kahverengi turizm tabelası
    for (const sx of [x0 + 480, x0 + 1260]) {
        if (sx > viewW + 120 || sx + 220 < -120)
            continue;
        const sy = groundY - 178;
        ctx.fillStyle = "#5a3a22";
        ctx.fillRect(sx + 18, sy + 30, 8, 148);
        ctx.fillRect(sx + 194, sy + 30, 8, 148);
        rrect(sx, sy, 220, 46, 6);
        ctx.fillStyle = "#6b3e1f";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText(durak.ad, 196, 17);
        ctx.fillText(durak.ad, sx + 110, sy + 17);
        fitText(durak.hat, 120, 11, "700");
        ctx.fillText(durak.hat, sx + 110, sy + 35);
    }
    // bekleyenler
    let k = 0;
    for (let x = x0 + 300; x < x1 - 80; x += 380, k++) {
        if (x < -30 || x > viewW + 30)
            continue;
        if (k % 2)
            drawAmca(x, groundY - 3, st.idx * 7 + k, true);
        else
            drawTeyze(x, groundY - 3, st.idx * 13 + k * 7 + 3, false, false);
    }
}
/** 3. bölüm engelleri; çizdiyse true */
function drawTeaObstacle(o) {
    const x = o.x, base = groundY;
    switch (o.kind) {
        case 0: { // çay çuvalı
            ctx.beginPath();
            ctx.moveTo(x + 2, base);
            ctx.quadraticCurveTo(x - 2, base - 18, x + 4, base - 28);
            ctx.lineTo(x + 32, base - 28);
            ctx.quadraticCurveTo(x + 38, base - 18, x + 34, base);
            ctx.closePath();
            fillOut("#efe6d0", 2.5);
            ctx.fillStyle = "#4f9e4c";
            ell(x + 18, base - 30, 12, 5);
            ctx.fill();
            ell(x + 12, base - 33, 4, 2);
            ctx.fill();
            ctx.strokeStyle = "#b9a983";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 6, base - 26);
            ctx.lineTo(x + 30, base - 26);
            ctx.stroke();
            ctx.fillStyle = "#2e7d3e";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("ÇAY", 26, 11, "900");
            ctx.fillText("ÇAY", x + 18, base - 12);
            return true;
        }
        case 1: { // üst üste çay kasaları
            for (let i = 0; i < 2; i++) {
                const y = base - 24 * (i + 1);
                rrect(x - 4, y, 32, 24, 2);
                fillOut("#c8955a", 2.2);
                ctx.fillStyle = "#8a6230";
                ctx.fillRect(x - 2, y + 7, 28, 2.5);
                ctx.fillRect(x - 2, y + 15, 28, 2.5);
            }
            ctx.fillStyle = "#4f9e4c";
            ell(x + 12, base - 49, 14, 5);
            ctx.fill();
            return true;
        }
        case 2: { // ahşap çit parçası
            ctx.fillStyle = "#8a5a32";
            for (const px of [x + 2, x + 22]) {
                rrect(px, base - 40, 7, 40, 2);
                fillOut("#9a6a3a", 2);
            }
            for (const y of [base - 32, base - 16]) {
                rrect(x - 4, y, 40, 6, 2);
                fillOut("#b07a44", 2);
            }
            return true;
        }
        case 3: { // yolda yatan inek
            const cx = x + 36;
            ell(cx, base - 14, 30, 14);
            fillOut("#f4efe6", 2.5);
            ctx.fillStyle = "#3a2a20";
            ell(cx - 10, base - 18, 9, 6, 0.3);
            ctx.fill();
            ell(cx + 14, base - 10, 7, 5);
            ctx.fill();
            limbO([[cx - 18, base - 4], [cx - 30, base - 2]], 5, "#f4efe6");
            limbO([[cx + 16, base - 4], [cx + 6, base - 1]], 5, "#f4efe6");
            // baş (sola bakar, geviş getirir)
            const ch = Math.sin(g.time * 6) * 1.5;
            ell(x + 2, base - 26 + ch * 0.3, 10, 8, -0.2);
            fillOut("#f4efe6", 2.2);
            ell(x - 6, base - 22 + ch * 0.3, 6, 5);
            fillOut("#f2b8b0", 1.8);
            ctx.fillStyle = OUT;
            circ(x + 2, base - 29, 1.5);
            ctx.fill();
            circ(x - 8, base - 22, 0.9);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x + 6, base - 33);
            ctx.lineTo(x + 9, base - 40);
            ctx.lineTo(x + 10, base - 32);
            ctx.closePath();
            fillOut("#e8d6b0", 1.5);
            ctx.fillStyle = "#ffd23a";
            circ(x + 4, base - 18, 3);
            ctx.fill(); // çan
            return true;
        }
        case 4: { // vargel: telden sarkan çay kasası
            const bottom = base - o.h, cx = x + o.w / 2, sw = Math.sin(g.time * 2.4 + x * 0.01) * 3;
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 400, base - 300);
            ctx.lineTo(cx + 400, base - 190);
            ctx.stroke();
            const cyy = base - 245 + 0; // makara (telin üstünde)
            circ(cx, cyy, 6);
            fillOut("#8a939c", 2);
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(cx, cyy);
            ctx.lineTo(cx + sw, bottom - 34);
            ctx.stroke();
            ctx.save();
            ctx.translate(sw, 0);
            rrect(x, bottom - 34, o.w, 34, 3);
            fillOut("#9aa5b1", 2.5);
            ctx.strokeStyle = "#6f7780";
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let k = 1; k < 5; k++) {
                ctx.moveTo(x + k * o.w / 5, bottom - 34);
                ctx.lineTo(x + k * o.w / 5, bottom);
            }
            ctx.stroke();
            ctx.fillStyle = "#4f9e4c";
            ell(x + o.w / 2, bottom - 34, o.w / 2 - 2, 7);
            ctx.fill();
            rrect(x + 8, bottom - 22, o.w - 16, 11, 2);
            fillOut("#ffd23a", 1.8);
            ctx.fillStyle = OUT;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("EĞİL!", o.w - 20, 9, "900");
            ctx.fillText("EĞİL!", cx, bottom - 16.3);
            ctx.restore();
            return true;
        }
        case 5: { // martı sürüsü: beyaz, gri kanatlı, sarı gagalı
            const bottom = base - o.h;
            for (let i = 0; i < 6; i++) {
                const px = x + 8 + hash(o.seed + i) * (o.w - 16), py = bottom - 14 - hash(o.seed + i * 3 + 1) * 130;
                const fl = Math.sin(g.time * 10 + i * 1.3);
                ctx.save();
                ctx.translate(px, py);
                ctx.scale(1.5, 1.5);
                ctx.beginPath();
                ctx.moveTo(-2, -1);
                ctx.quadraticCurveTo(-8, -8 - 6 * fl, -16, -3 - 8 * fl);
                ctx.lineTo(-4, 1);
                ctx.closePath();
                fillOut("#b8c2cc", 1.6);
                ctx.fillStyle = OUT;
                ctx.beginPath();
                ctx.moveTo(-16, -3 - 8 * fl);
                ctx.lineTo(-13, -1 - 6.5 * fl);
                ctx.lineTo(-12, -4 - 6 * fl);
                ctx.closePath();
                ctx.fill();
                ell(0, 0, 9, 4.5);
                fillOut("#ffffff", 2);
                circ(-8, -3, 3.8);
                fillOut("#ffffff", 1.8);
                ctx.beginPath();
                ctx.moveTo(-11, -3.4);
                ctx.lineTo(-16, -2);
                ctx.lineTo(-11, -1.4);
                ctx.closePath();
                fillOut("#ffd23a", 1.2);
                ctx.fillStyle = OUT;
                circ(-9, -4, 1);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(2, -1);
                ctx.quadraticCurveTo(8, -9 - 6 * fl, 15, -4 - 8 * fl);
                ctx.lineTo(5, 1);
                ctx.closePath();
                fillOut("#cfd8e0", 1.6);
                ctx.fillStyle = OUT;
                ctx.beginPath();
                ctx.moveTo(15, -4 - 8 * fl);
                ctx.lineTo(12, -1.5 - 6.5 * fl);
                ctx.lineTo(11, -5 - 6 * fl);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
            return true;
        }
        case 7: { // arı sürüsü (Anzer arıları): koyu bulut + sarı-siyah arılar
            const bottom = base - o.h, cx = x + o.w / 2, cy = bottom - 50;
            ctx.fillStyle = "rgba(60,40,10,0.18)";
            ell(cx, cy, o.w / 2 + 12, 56);
            ctx.fill();
            for (let i = 0; i < 16; i++) {
                const a = g.time * (3 + hash(o.seed + i) * 3) + i * 2.1;
                const bx = cx + Math.cos(a) * (8 + hash(i + o.seed) * (o.w / 2)), by = cy + Math.sin(a * 1.3) * (10 + hash(i * 7) * 42);
                ctx.save();
                ctx.translate(bx, by);
                ctx.fillStyle = "rgba(255,255,255,0.85)";
                ell(-1, -4, 3.5, 2.2, Math.sin(g.time * 60 + i));
                ctx.fill();
                ell(0, 0, 4.6, 3.2);
                fillOut("#ffd23a", 1.4);
                ctx.fillStyle = OUT;
                ctx.fillRect(-1.5, -3, 1.5, 6);
                ctx.fillRect(1.5, -3, 1.3, 6);
                ctx.restore();
            }
            return true;
        }
        case 10: { // Hamsi Reis'in fırlattığı, yerde çırpınarak kayan yavru hamsi
            const cx = x + o.w / 2, cy = base - 8, fl = Math.sin(g.time * 30) * 0.4;
            ctx.fillStyle = "rgba(160,200,230,0.6)";
            for (let i = 0; i < 3; i++) {
                circ(cx - 16 - i * 9, base - 2 - i * 2, 2 + i);
                ctx.fill();
            }
            ctx.save();
            ctx.translate(cx, cy - Math.abs(Math.sin(g.time * 15)) * 6);
            ctx.rotate(fl);
            ctx.beginPath();
            ctx.moveTo(-12, 0);
            ctx.quadraticCurveTo(0, -8, 11, 0);
            ctx.quadraticCurveTo(0, 6, -12, 0);
            fillOut("#cfe0ea", 1.8);
            ctx.fillStyle = "#2b5878";
            ctx.beginPath();
            ctx.moveTo(-10, -1);
            ctx.quadraticCurveTo(0, -7, 10, -1);
            ctx.quadraticCurveTo(0, -3, -10, -1);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(17, -5);
            ctx.lineTo(17, 5);
            ctx.closePath();
            fillOut("#6f9fbf", 1.4);
            ctx.fillStyle = OUT;
            circ(-7, -1, 1.3);
            ctx.fill();
            ctx.restore();
            return true;
        }
        case 6:
            drawTeyze(x + o.w / 2, base, o.seed, true, true);
            return true;
    }
    return false;
}
/** Karşıdan gelen çay kamyonu (+ römork): çuvalların üstüne çıkılır */
function drawTeaTruck(tr) {
    const top = groundY - TRAIN_ROOF, bot = groundY;
    for (let c = 0; c < tr.cars; c++) {
        const x0 = tr.x + c * (CAR_LEN + 10);
        if (x0 > viewW + 40 || x0 + CAR_LEN < -40)
            continue;
        // şasi + tekerlekler
        rrect(x0 + 4, bot - 30, CAR_LEN - 8, 10, 3);
        fillOut("#30343f", 2);
        for (const wx of c === 0 ? [x0 + 46, x0 + 200, x0 + 250] : [x0 + 60, x0 + 110, x0 + 220, x0 + 270]) {
            circ(wx, bot - 13, 13);
            fillOut("#2b2b33", 2.5);
            circ(wx, bot - 13, 5);
            fillOut("#9aa5b1", 1.5);
        }
        const bedX = c === 0 ? x0 + 96 : x0 + 6;
        // kasa (yan kapaklar) + çuval yığını; çatı = çuvalların üstü
        rrect(bedX, top + 40, x0 + CAR_LEN - 6 - bedX, 34, 3);
        fillOut("#2f74a8", 2.5);
        ctx.strokeStyle = "#245a84";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = bedX + 30; x < x0 + CAR_LEN - 10; x += 30) {
            ctx.moveTo(x, top + 42);
            ctx.lineTo(x, top + 72);
        }
        ctx.stroke();
        for (let r = 0; r < 2; r++)
            for (let x = bedX + 2 + (r % 2) * 14; x < x0 + CAR_LEN - 30; x += 30) {
                const y = top + 22 - r * 20;
                ctx.beginPath();
                ctx.moveTo(x, y + 20);
                ctx.quadraticCurveTo(x - 2, y + 4, x + 4, y + 1);
                ctx.lineTo(x + 24, y + 1);
                ctx.quadraticCurveTo(x + 30, y + 4, x + 28, y + 20);
                ctx.closePath();
                fillOut("#efe6d0", 2);
                ctx.fillStyle = "#2e7d3e";
                ctx.fillRect(x + 8, y + 8, 12, 3);
            }
        if (c === 0) {
            // kabin (sola bakar)
            ctx.beginPath();
            ctx.moveTo(x0 + 92, top + 6);
            ctx.lineTo(x0 + 30, top + 6);
            ctx.quadraticCurveTo(x0 + 10, top + 8, x0 + 8, top + 34);
            ctx.lineTo(x0 + 2, top + 40);
            ctx.lineTo(x0 + 2, bot - 22);
            ctx.lineTo(x0 + 92, bot - 22);
            ctx.closePath();
            fillOut("#d8423a", 3);
            rrect(x0 + 14, top + 12, 34, 26, 4);
            fillOut("#2d4b6e", 2);
            ctx.strokeStyle = "rgba(255,255,255,0.35)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x0 + 20, top + 34);
            ctx.lineTo(x0 + 32, top + 16);
            ctx.stroke();
            rrect(x0 + 54, top + 12, 30, 22, 3);
            fillOut("#2d4b6e", 2);
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("RİZE ÇAY", 60, 10, "900");
            ctx.fillText("RİZE ÇAY", x0 + 60, top + 50);
            rrect(x0 + 2, bot - 34, 14, 8, 2);
            fillOut("#9aa5b1", 1.5);
            const fl = Math.floor(g.time * 10) % 2 === 0;
            circ(x0 + 8, top + 52, 5);
            fillOut(fl ? "#fff7c2" : "#ffd23a", 2);
            ctx.fillStyle = "rgba(255, 236, 150, 0.16)";
            ctx.beginPath();
            ctx.moveTo(x0 + 6, top + 48);
            ctx.lineTo(x0 - 240, top + 10);
            ctx.lineTo(x0 - 240, groundY + 4);
            ctx.lineTo(x0 + 6, top + 58);
            ctx.closePath();
            ctx.fill();
            // kabin üstü düz (çuvallarla aynı yükseklik)
            rrect(x0 + 26, top - 1, 68, 8, 3);
            fillOut("#b5352d", 2);
        }
        else {
            ctx.fillStyle = "#30343f";
            ctx.fillRect(x0 - 12, bot - 28, 16, 5);
        }
    }
    if (Math.random() < 0.5)
        burst(tr.x + tr.len, groundY - 6, 1, { colors: ["rgba(130,100,60,0.6)"], speed: 60, up: 1, kind: 0, life: 0.5, grav: 100, vx: 60 });
}
// ---------- Hamsi Reis: dev hamsi ----------
function hamsiBody(cx, top, footY, w, flex) {
    const mid = (top + footY) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + 4, top);
    ctx.bezierCurveTo(cx + w * 0.9, top + 10, cx + w * 1.1, mid - 20, cx + w * 0.95, mid + 10);
    ctx.bezierCurveTo(cx + w * 0.8, footY - 60, cx + 14 + flex, footY - 36, cx + 8 + flex, footY - 24);
    ctx.lineTo(cx + 30 + flex * 1.5, footY - 2); // kuyruk yüzgeci (çatal)
    ctx.quadraticCurveTo(cx + 8 + flex, footY - 8, cx + flex, footY - 16);
    ctx.quadraticCurveTo(cx - 8 + flex, footY - 8, cx - 30 + flex * 1.5, footY - 2);
    ctx.lineTo(cx - 8 + flex, footY - 24);
    ctx.bezierCurveTo(cx - 14 + flex, footY - 36, cx - w * 0.8, footY - 60, cx - w * 0.95, mid + 10);
    ctx.bezierCurveTo(cx - w * 1.1, mid - 20, cx - w * 0.8, top + 14, cx + 4, top);
    ctx.closePath();
}
function drawHamsiFin(x, y, ang, len = 30) {
    const ex = x + Math.sin(ang) * len, ey = y + Math.cos(ang) * len;
    limbO([[x, y], [ex, ey]], 8, "#6f9fbf");
    ctx.beginPath();
    ctx.ellipse(ex, ey, 10, 6, -ang + Math.PI / 2, 0, Math.PI * 2);
    fillOut("#8fb8cf", 2.2);
}
/** mode: 0 kovalama, 1 yavru hamsi fırlatmaya hazırlanma, 2 yakalayıp başının üstüne kaldırma */
function drawHamsi(cx, footY, t, danger, mode = 0) {
    const w = 40;
    const hop = mode === 2 ? Math.abs(Math.sin(t * 14)) * 4 : Math.abs(Math.sin(t * 9)) * 12; // kuyruğu üstünde zıplar
    const fy = footY - hop, top = fy - 170, flex = Math.sin(t * 18) * 4;
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ell(cx + 2, footY + 1, 40 - hop, 5);
    ctx.fill();
    // arka yüzgeç-kol
    const arm = Math.sin(t * 10);
    if (mode === 1) {
        drawHamsiFin(cx - w + 6, top + 92, Math.PI + 0.9, 34);
        const hx = cx - w + 6 + Math.sin(Math.PI + 0.9) * 34, hy = top + 92 + Math.cos(Math.PI + 0.9) * 34;
        ctx.save();
        ctx.translate(hx - 4, hy - 8);
        ctx.rotate(-0.8);
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.quadraticCurveTo(0, -7, 11, 0);
        ctx.quadraticCurveTo(0, 6, -12, 0);
        fillOut("#cfe0ea", 1.8);
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(16, -5);
        ctx.lineTo(16, 5);
        ctx.closePath();
        fillOut("#6f9fbf", 1.4);
        ctx.restore();
    }
    else if (mode === 2) {
        limbO([[cx - w + 10, top + 80], [cx - 34, top - 6]], 8, "#6f9fbf");
        circ(cx - 34, top - 6, 8);
        fillOut("#8fb8cf", 2.2);
    }
    else
        drawHamsiFin(cx - w + 6, top + 92, -1.9 - arm * 0.6);
    // gövde: sırtı koyu mavi-yeşil, karnı gümüş, ortada parlak şerit
    hamsiBody(cx, top, fy, w, flex);
    ctx.fillStyle = "#e3ecf2";
    ctx.fill();
    ctx.save();
    hamsiBody(cx, top, fy, w, flex);
    ctx.clip();
    ctx.fillStyle = "#2b5878";
    ctx.beginPath();
    ctx.moveTo(cx - 80, top - 10);
    ctx.lineTo(cx + 4, top - 10);
    ctx.bezierCurveTo(cx - 6, top + 60, cx - 4, fy - 80, cx - 2 + flex, fy);
    ctx.lineTo(cx - 80, fy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8fc6e0";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + 2, top + 64);
    ctx.bezierCurveTo(cx + 2, top + 110, cx + 4, fy - 70, cx + 2 + flex, fy - 26);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ell(cx + 18, top + 110, 7, 34);
    ctx.fill();
    ctx.restore();
    hamsiBody(cx, top, fy, w, flex);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // sırt yüzgeci (solda)
    ctx.beginPath();
    ctx.moveTo(cx - w * 1.02, top + 96);
    ctx.lineTo(cx - w - 16, top + 112);
    ctx.lineTo(cx - w * 0.98, top + 128);
    ctx.closePath();
    fillOut("#6f9fbf", 2);
    // solungaç
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx + 2, top + 40, 34, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();
    // göz (balık gözü: büyük, yuvarlak)
    const ey = top + 34, ex = cx + 16, focus = 2.5 + danger * 2;
    parisEyes = [ex, ex + 22, ey];
    if (mode === 2) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(ex, ey + 4, 9, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
    }
    else {
        circ(ex, ey, 13);
        fillOut("#fff", 2.5);
        ctx.fillStyle = "#2b2233";
        circ(ex + focus, ey + 1, 7);
        ctx.fill();
        ctx.fillStyle = "#fff";
        circ(ex + focus + 2.5, ey - 2, 2.2);
        ctx.fill();
        limbO([[ex - 13, ey - 16], [ex + 10, ey - 12]], 5, "#1c2a3a"); // kızgın kaş
    }
    // ağız (sağ üstte) + bıyık
    const open = mode === 2 ? 10 + Math.abs(Math.sin(t * 14)) * 4 : 3 + danger * 9;
    ell(cx + 32, top + 58, 9, open);
    fillOut("#5a1a1a", 2.2);
    ctx.beginPath();
    ctx.moveTo(cx + 24, top + 50);
    ctx.quadraticCurveTo(cx + 34, top + 44, cx + 44, top + 50);
    ctx.quadraticCurveTo(cx + 50, top + 48, cx + 50, top + 42);
    ctx.quadraticCurveTo(cx + 54, top + 52, cx + 44, top + 54);
    ctx.quadraticCurveTo(cx + 34, top + 50, cx + 24, top + 54);
    ctx.closePath();
    fillOut("#1c1c24", 1.5);
    // kasket
    ctx.beginPath();
    ctx.ellipse(cx + 2, top + 6, 26, 12, -0.1, Math.PI, 0);
    ctx.closePath();
    fillOut("#3a3a44", 2.2);
    ctx.beginPath();
    ctx.moveTo(cx + 14, top + 6);
    ctx.quadraticCurveTo(cx + 34, top + 2, cx + 42, top + 10);
    ctx.lineTo(cx + 16, top + 10);
    ctx.closePath();
    fillOut("#2b2b33", 2);
    ctx.fillStyle = "#4a4a56";
    ctx.fillRect(cx - 14, top - 2, 20, 2);
    // ön yüzgeç-kol
    if (mode === 2) {
        limbO([[cx + w - 6, top + 84], [cx + 36, top - 6]], 8, "#6f9fbf");
        circ(cx + 36, top - 6, 8);
        fillOut("#8fb8cf", 2.2);
    }
    else
        drawHamsiFin(cx + w - 6, top + 96, 1.55 + arm * 0.6 - danger * 0.3);
    if (mode === 1)
        speech(cx + 92, top + 16, "Al hamsi!");
    if (mode === 2 || hideNames)
        return;
    font(14, "900");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // uzun gövdeli: isim üstte ekrana sığmayacağı için karnında kuşak gibi
    const ty = top + 128;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    rrect(cx - 42, ty - 11, 84, 22, 8);
    ctx.fill();
    ctx.fillStyle = "#ffcf6e";
    ctx.fillText("Hamsi Reis", cx, ty + 1);
}
/** Sahil: kumsal, dalgalar, balıkçı kayığı; sonda Hamsi Reis ağla çekilir */
function drawSeaEnd(x) {
    if (x > viewW + 400)
        return;
    const P = KSKY[g.sky];
    // kum
    ctx.beginPath();
    ctx.moveTo(x + 20, groundY - 2);
    ctx.quadraticCurveTo(x + 90, groundY - 6, x + 170, groundY + 22);
    ctx.lineTo(x + 170, groundY + 400);
    ctx.lineTo(x + 20, groundY + 400);
    ctx.closePath();
    ctx.fillStyle = g.sky === 2 ? "#6a6250" : "#ead9a6";
    ctx.fill();
    // deniz
    const sy = groundY + 18;
    ctx.fillStyle = P.sea;
    ctx.fillRect(x + 140, sy, viewW * 3, 500);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
        const wy = sy + 2 + i * 12, wo = Math.sin(g.time * 2 + i) * 8;
        for (let wx = x + 150 + i * 20 + wo; wx < viewW + 900; wx += 60) {
            ctx.moveTo(wx, wy);
            ctx.quadraticCurveTo(wx + 12, wy - 6, wx + 24, wy);
        }
    }
    ctx.stroke();
    // ahşap tabela
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(x + 4, groundY - 90, 7, 90);
    rrect(x - 50, groundY - 120, 116, 36, 5);
    fillOut("#6b3e1f", 2.5);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText("KARADENİZ", 104, 15, "900");
    ctx.fillText("KARADENİZ", x + 8, groundY - 101);
    // balıkçı kayığı
    const bx = x + 300, by = sy + 6 + Math.sin(g.time * 2) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - 70, by - 26);
    ctx.lineTo(bx + 76, by - 30);
    ctx.quadraticCurveTo(bx + 66, by + 4, bx + 40, by + 8);
    ctx.lineTo(bx - 50, by + 8);
    ctx.quadraticCurveTo(bx - 66, by - 4, bx - 70, by - 26);
    ctx.closePath();
    fillOut("#f4efe6", 2.5);
    ctx.fillStyle = "#2f74a8";
    ctx.fillRect(bx - 66, by - 16, 136, 5);
    ctx.fillStyle = "#d8423a";
    ctx.fillRect(bx - 60, by - 6, 120, 4);
    rrect(bx - 10, by - 62, 40, 34, 3);
    fillOut("#ffffff", 2.2);
    rrect(bx - 4, by - 56, 12, 10, 2);
    fillOut("#2d4b6e", 1.5);
    ctx.fillStyle = OUT;
    ctx.fillRect(bx - 46, by - 120, 4, 94); // vinç direği
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.beginPath();
    ctx.moveTo(bx - 44, by - 118);
    ctx.lineTo(bx - 110, by - 100);
    ctx.stroke();
    drawAmca(bx + 46, by - 28, 1, true);
    // ağ: Hamsi Reis denize düştükten sonra yukarı çekilir
    const k = g.win >= 0 && g.slip >= LEAP_T + 0.9 ? Math.min(1, (g.slip - LEAP_T - 0.9) / 0.8) : -1;
    if (k >= 0) {
        const nx = bx - 110, ny = sy + 30 - k * 120;
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(nx, by - 100);
        ctx.lineTo(nx, ny - 60);
        ctx.stroke();
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(Math.PI + Math.sin(g.time * 8) * 0.2);
        ctx.scale(0.5, 0.5);
        drawHamsi(0, 60, g.time, 1, 2);
        ctx.restore();
        // ağ dokusu
        ctx.save();
        ell(nx, ny - 8, 32, 50);
        ctx.clip();
        ctx.strokeStyle = "rgba(60,50,40,0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = -6; i < 7; i++) {
            ctx.moveTo(nx - 40 + i * 9, ny - 70);
            ctx.lineTo(nx + 40 + i * 9, ny + 50);
            ctx.moveTo(nx + 40 + i * 9, ny - 70);
            ctx.lineTo(nx - 40 + i * 9, ny + 50);
        }
        ctx.stroke();
        ctx.restore();
        ell(nx, ny - 8, 32, 50);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#ff7a2a";
        for (let i = 0; i < 5; i++) {
            circ(nx - 28 + i * 14, ny - 52 + Math.abs(i - 2) * 4, 3.5);
            ctx.fill();
        } // şamandıra
        if (g.slip > LEAP_T + 1.3)
            speech(Math.min(viewW - 90, bx + 40), by - 150, "Rast geldi!");
    }
}
/** Hafif Karadeniz çisentisi */
function drawDrizzle(n, alpha) {
    ctx.strokeStyle = `rgba(220,235,245,${alpha})`;
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
        const x = ((hash(i) * (viewW + 100) - g.time * 120 - g.bgOff * 0.2) % (viewW + 100) + viewW + 100) % (viewW + 100) - 50;
        const y = ((hash(i + 40) * viewH + g.time * 520) % (viewH + 40)) - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 14);
    }
    ctx.stroke();
}
/** Sis: gri perde, sürüklenen bulutlar; yalnızca koşucunun çevresi seçilir */
function drawFog() {
    const L = darkLevel();
    if (L <= 0)
        return;
    const fx = runnerX + 70, fy = groundY - g.runY - 40;
    const gr = ctx.createRadialGradient(fx, fy, 40, fx, fy, 250);
    gr.addColorStop(0, `rgba(214, 222, 226, ${L * 0.05})`);
    gr.addColorStop(0.45, `rgba(214, 222, 226, ${L * 0.65})`);
    gr.addColorStop(1, `rgba(214, 222, 226, ${L * 0.97})`);
    ctx.fillStyle = gr;
    ctx.fillRect(-50, -50, viewW + 100, viewH + 100);
    ctx.fillStyle = `rgba(240, 244, 246, ${0.35 * L})`;
    for (let i = 0; i < 6; i++) {
        const x = ((i * 240 - g.time * (60 + i * 15)) % (viewW + 500) + viewW + 500) % (viewW + 500) - 250;
        ell(x, groundY - 40 - i * 40, 200, 26);
        ctx.fill();
    }
    drawDrizzle(70, 0.6 * L);
}
/** 2. bölüm sonu: koşucunun yamaç paraşütü kanadı */
function drawParaWing(cx, footY) {
    const wy = footY - 150;
    ctx.strokeStyle = "rgba(43,34,51,0.75)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const k of [-1, -0.5, 0.5, 1]) {
        ctx.moveTo(cx + k * 62, wy + 12 - Math.abs(k) * 2);
        ctx.lineTo(cx + k * 4, footY - 54);
    }
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 74, wy + 14);
    ctx.quadraticCurveTo(cx, wy - 30, cx + 74, wy + 14);
    ctx.quadraticCurveTo(cx, wy - 10, cx - 74, wy + 14);
    ctx.closePath();
    ctx.clip();
    const cols = ["#e8433a", "#ffffff", "#e8433a", "#ffd23a", "#e8433a", "#ffffff", "#e8433a"];
    for (let i = 0; i < 7; i++) {
        ctx.fillStyle = cols[i];
        ctx.fillRect(cx - 74 + i * 21.2, wy - 34, 21.2, 52);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(cx - 74, wy + 14);
    ctx.quadraticCurveTo(cx, wy - 30, cx + 74, wy + 14);
    ctx.quadraticCurveTo(cx, wy - 10, cx - 74, wy + 14);
    ctx.closePath();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.stroke();
}
// =====================================================================
// ---------- 4–7. bölümler için ortak çizim yardımcıları ----------
// =====================================================================
/** Basit çizgi film insan: hamal, memur, çaycı, turist, simitçi, gevrekçi... */
function drawFolk(cx, footY, seed, walking, faceLeft, style) {
    const s = walking ? Math.sin(g.time * 9 + seed) : 0;
    const skin = ["#e0ac69", "#c68642", "#f1c27d", "#8d5524"][seed % 4];
    const shirt = style === "memur" ? "#3d4a5c" : style === "turist" ? ["#ff7a2a", "#2f8fe0", "#e85d75"][seed % 3] : style === "hamal" ? "#7a6a52" : ["#4a6fa5", "#7a4a2a", "#3e7d4f", "#8e44ad"][seed % 4];
    ctx.save();
    ctx.translate(cx, footY);
    if (faceLeft)
        ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ell(0, 0, 13, 3);
    ctx.fill();
    const pants = style === "memur" ? "#2a3140" : style === "turist" ? "#d9c79a" : "#3d3d48";
    limbO([[-3, -26], [-3 - s * 7, -3]], 5, pants);
    limbO([[3, -26], [3 + s * 7, -3]], 5, pants);
    if (style === "hamal") {
        // sırtta semer ve üst üste kutular
        rrect(-26, -78, 22, 18, 2);
        fillOut("#c8955a", 2);
        rrect(-28, -60, 26, 22, 2);
        fillOut("#b07a44", 2);
        ctx.fillStyle = "#8a6230";
        ctx.fillRect(-26, -50, 22, 2);
        rrect(-12, -50, 8, 26, 3);
        fillOut("#5a4a3a", 1.6);
    }
    rrect(-9, -50, 18, 26, 6);
    fillOut(shirt, 2.2);
    if (style === "memur") {
        ctx.fillStyle = "#fff";
        ctx.fillRect(-2, -50, 4, 12);
        ctx.fillStyle = "#c0392b";
        ctx.fillRect(-1, -48, 2, 12);
    }
    circ(1, -57, 7.5);
    fillOut(skin, 2);
    ctx.fillStyle = OUT;
    circ(5, -58, 1.2);
    ctx.fill();
    if (style === "memur" || style === "hamal") {
        ctx.fillStyle = "#2b1a14";
        ctx.fillRect(2, -54, 7, 2);
    }
    // saç / şapka
    if (style === "turist") {
        ctx.beginPath();
        ctx.ellipse(1, -62, 11, 4, 0, Math.PI, 0);
        ctx.closePath();
        fillOut("#f4e3b0", 1.6);
        ctx.fillStyle = "#f4e3b0";
        ctx.fillRect(-10, -63, 22, 2.5);
    }
    else if (style === "simitci") {
        ell(1, -68, 14, 3.5);
        fillOut("#b07a44", 1.6);
        for (let i = -2; i <= 2; i++) {
            circ(1 + i * 5, -72, 3.2);
            ctx.strokeStyle = "#c8782f";
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }
    else {
        ctx.beginPath();
        ctx.arc(1, -59, 8, Math.PI * 1.05, Math.PI * 1.95);
        ctx.lineTo(8, -58);
        ctx.closePath();
        ctx.fillStyle = ["#2b1a14", "#5a3a22", "#999", "#1c1c24"][seed % 4];
        ctx.fill();
    }
    // kollar ve elde tutulanlar
    if (style === "memur") {
        limbO([[3, -46], [8 + s * 4, -30]], 4, shirt);
        rrect(6 + s * 4, -32, 14, 11, 2);
        fillOut("#6b3e1f", 1.6);
    }
    else if (style === "caycı" || style === "cayci") {
        limbO([[3, -46], [12, -42], [14, -48]], 4, shirt);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(14, -48);
        ctx.lineTo(14, -68);
        ctx.stroke(); // askılı tepsi
        ell(14, -50, 12, 2.5);
        fillOut("#d9a441", 1.4);
        for (const bx of [8, 14, 20]) {
            rrect(bx - 2, -57, 4, 6, 1);
            fillOut("rgba(255,255,255,0.9)", 0.8);
            ctx.fillStyle = "#b5422a";
            ctx.fillRect(bx - 1.4, -55, 2.8, 3.5);
        }
    }
    else if (style === "turist") {
        limbO([[3, -46], [10, -48]], 4, shirt);
        rrect(8, -54, 10, 8, 2);
        fillOut("#2b2b33", 1.4);
        ctx.fillStyle = "#8fd3ff";
        circ(17, -50, 2);
        ctx.fill();
    }
    else
        limbO([[3, -46], [9 - s * 5, -30]], 4, shirt);
    ctx.restore();
}
/** Telden/ipten sarkan şeyler (eğilinecek): ip engelin üstünde, eşyalar alt kenara kadar iner */
function drawHanging(o, n, item) {
    const bottom = groundY - o.h, ry = bottom - 34;
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(o.x - 34, ry - 200, 5, 200);
    ctx.fillRect(o.x + o.w + 30, ry - 200, 5, 200);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(o.x - 32, ry - 6);
    ctx.quadraticCurveTo(o.x + o.w / 2, ry + 10, o.x + o.w + 32, ry - 6);
    ctx.stroke();
    for (let i = 0; i < n; i++) {
        const x = o.x + (i + 0.5) * (o.w / n);
        item(i, x + Math.sin(g.time * 3 + i) * 1.5, ry + 2);
    }
}
/** Kuş sürüsü: güvercin ya da kuğu */
function drawFlock(o, swan) {
    const bottom = groundY - o.h;
    for (let i = 0; i < (swan ? 4 : 7); i++) {
        const px = o.x + 8 + hash(o.seed + i) * (o.w - 16), py = bottom - 12 - hash(o.seed + i * 3 + 1) * 120;
        const fl = Math.sin(g.time * (swan ? 7 : 12) + i * 1.3);
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(swan ? 1.6 : 1.3, swan ? 1.6 : 1.3);
        const body = swan ? "#ffffff" : ["#8a93a6", "#a3abbd", "#6f7890"][i % 3];
        ctx.beginPath();
        ctx.moveTo(2, -1);
        ctx.quadraticCurveTo(8, -9 - 7 * fl, 16, -4 - 9 * fl);
        ctx.lineTo(5, 1);
        ctx.closePath();
        fillOut(swan ? "#f0f0f0" : "#9aa3b5", 1.4);
        ell(0, 0, 8, 4);
        fillOut(body, 1.8);
        if (swan) {
            limbO([[-6, -1], [-11, -5], [-15, -5]], 2.4, "#ffffff");
            ctx.beginPath();
            ctx.moveTo(-15, -6);
            ctx.lineTo(-20, -4.5);
            ctx.lineTo(-15, -3.5);
            ctx.closePath();
            fillOut("#ff8a2a", 1);
            ctx.fillStyle = OUT;
            circ(-14, -6, 0.9);
            ctx.fill();
        }
        else {
            circ(-7, -2.5, 3.6);
            fillOut(body, 1.6);
            ctx.fillStyle = "#5fae8a";
            ctx.fillRect(-6, 0, 3, 2);
            ctx.fillStyle = "#e8a33a";
            ctx.beginPath();
            ctx.moveTo(-10, -3);
            ctx.lineTo(-13, -2);
            ctx.lineTo(-10, -1);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = OUT;
            circ(-8, -3.4, 0.9);
            ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(-2, -1);
        ctx.quadraticCurveTo(-7, -8 - 6 * fl, -13, -3 - 8 * fl);
        ctx.lineTo(-3, 1);
        ctx.closePath();
        fillOut(swan ? "#ffffff" : "#b8c0cf", 1.4);
        ctx.restore();
    }
}
/** Kovalayanların fırlattığı küçük şeyler: 0 patates 1 sucuk 2 hamsi 3 simit 4 çömlek 5 fıstık */
function drawMini(type, cx, cy, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    switch (type) {
        case 0:
            ell(0, 0, 10, 8, 0.3);
            fillOut("#d9a85a", 2);
            ctx.fillStyle = "#9a6a30";
            circ(-3, -2, 1.5);
            ctx.fill();
            circ(4, 2, 1.3);
            ctx.fill();
            break;
        case 1:
            ctx.beginPath();
            ctx.arc(0, 0, 9, Math.PI * 0.15, Math.PI * 1.85);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 8;
            ctx.stroke();
            ctx.strokeStyle = "#a8322a";
            ctx.lineWidth = 5;
            ctx.stroke();
            break;
        case 2:
            ctx.beginPath();
            ctx.moveTo(-12, 0);
            ctx.quadraticCurveTo(0, -8, 11, 0);
            ctx.quadraticCurveTo(0, 6, -12, 0);
            fillOut("#cfe0ea", 1.8);
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(16, -5);
            ctx.lineTo(16, 5);
            ctx.closePath();
            fillOut("#6f9fbf", 1.4);
            ctx.fillStyle = OUT;
            circ(-7, -1, 1.3);
            ctx.fill();
            break;
        case 3:
            circ(0, 0, 10);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 9;
            ctx.stroke();
            ctx.strokeStyle = "#c8782f";
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.fillStyle = "#f6e7b8";
            for (let i = 0; i < 8; i++) {
                const a = i * 0.8;
                ctx.fillRect(Math.cos(a) * 10 - 1, Math.sin(a) * 10 - 0.6, 2, 1.2);
            }
            break;
        case 4:
            ell(0, 2, 9, 8);
            fillOut("#b5562a", 2);
            rrect(-4, -11, 8, 6, 2);
            fillOut("#b5562a", 1.6);
            ctx.fillStyle = "#f4e3b0";
            ell(0, -11, 4, 1.6);
            ctx.fill();
            break;
        default:
            ell(0, 0, 9, 7);
            fillOut("#e8d6a8", 2);
            ctx.beginPath();
            ctx.moveTo(-6, -2);
            ctx.quadraticCurveTo(0, -7, 6, -2);
            ctx.quadraticCurveTo(0, 2, -6, -2);
            ctx.fillStyle = "#7cb342";
            ctx.fill();
            break;
    }
    ctx.restore();
}
/** Yerde yuvarlanan atılmış şey (tür 10) */
function drawThrown(o, type) {
    const cx = o.x + o.w / 2;
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ell(cx, groundY, 10, 2.5);
    ctx.fill();
    drawMini(type, cx, groundY - 10, g.time * -14);
}
let hideNames = false; // finalde arka sıradakilerin isim etiketleri gizlenir
/** Ortak isim kuşağı (uzun kovalayanlarda gövdenin üstünde) */
function nameTag(cx, ty, text) {
    if (hideNames)
        return;
    font(14, "900");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 20;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    rrect(cx - w / 2, ty - 11, w, 22, 8);
    ctx.fill();
    ctx.fillStyle = "#ffcf6e";
    ctx.fillText(text, cx, ty + 1);
}
/** Basit gökyüzü (gündüz / gün batımı / gece) + bulutlar */
function drawSimpleSky(P, sunY = 60) {
    const sk = ctx.createLinearGradient(0, 0, 0, groundY);
    sk.addColorStop(0, P.top);
    sk.addColorStop(1, P.bot);
    ctx.fillStyle = sk;
    ctx.fillRect(-200, -200, viewW + 400, viewH + 400);
    if (g.sky === 2) {
        ctx.fillStyle = "#fff";
        for (let i = 0; i < 40; i++)
            ctx.fillRect(hash(i) * viewW, hash(i + 99) * (groundY - 160), 1.5, 1.5);
    }
    ctx.fillStyle = g.sky === 2 ? "#f4f1dc" : g.sky === 1 ? "#ffb27a" : "rgba(255,250,220,0.9)";
    circ(viewW * 0.8, g.sky === 1 ? groundY - 120 : sunY, g.sky === 2 ? 15 : 24);
    ctx.fill();
    ctx.fillStyle = P.cloud;
    const off = g.bgOff;
    for (let i = -1; i < viewW / 260 + 2; i++) {
        const idx = Math.floor((off * 0.03) / 260) + i;
        const cx = i * 260 - ((off * 0.03) % 260) + hash(idx) * 80, cy = 30 + hash(idx + 7) * 60;
        ell(cx, cy, 40, 11);
        ctx.fill();
        ell(cx + 22, cy - 8, 24, 12);
        ctx.fill();
    }
}
/** Kayan katman yardımcısı: her `gapW` birimde bir çizim çağırır */
function every(off, par, gapW, fn) {
    const o = off * par, L = -viewW * 0.5, R = viewW * 1.5;
    for (let i = Math.floor((o + L) / gapW); i <= Math.floor((o + R) / gapW); i++)
        fn(i * gapW - o, i);
}
// =====================================================================
// ---------- 4. bölüm: İstanbul ----------
// Boğaz kıyısı: deniz, karşı kıyıda kubbeler ve köprü, Arnavut kaldırımı
// =====================================================================
const ISKY = [
    { top: "#5aa7e6", bot: "#d6ecfa", cloud: "rgba(255,255,255,0.85)", sea: "#2a6f9e", seaL: "#8fc6e8", shore: "#8b8fa8", dome: "#a3a7bd", ground: "#a7a39a", groundD: "#8c887f", wall: "#c9c2b2" },
    { top: "#3d3d86", bot: "#f7a76c", cloud: "rgba(255,200,170,0.7)", sea: "#4d4f86", seaL: "#f7a76c", shore: "#5e4f73", dome: "#6e5c86", ground: "#9a8f8a", groundD: "#7e7470", wall: "#bfa89a" },
    { top: "#0a1028", bot: "#26335c", cloud: "rgba(120,140,180,0.25)", sea: "#121f40", seaL: "#ffd678", shore: "#1c2238", dome: "#262c48", ground: "#4a4a52", groundD: "#3a3a42", wall: "#5a5a66" },
];
function drawIstanbulSky() {
    const P = ISKY[g.sky];
    drawSimpleSky(P);
    const off = g.bgOff;
    // karşı kıyı: tepeler, kubbeler, minareler
    ctx.fillStyle = P.shore;
    ctx.beginPath();
    ctx.moveTo(-20, groundY - 70);
    for (let x = -20; x <= viewW + 20; x += 12)
        ctx.lineTo(x, groundY - 92 - 16 * Math.sin((x + off * 0.02) * 0.008) - 8 * Math.sin((x + off * 0.02) * 0.03));
    ctx.lineTo(viewW + 20, groundY - 70);
    ctx.closePath();
    ctx.fill();
    every(off, 0.02, 420, (x, i) => {
        if (hash(i * 3) < 0.35)
            return;
        const y = groundY - 100, c = P.dome;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, 26, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x - 34, y, 68, 14);
        ctx.beginPath();
        ctx.arc(x - 30, y + 2, 12, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 30, y + 2, 12, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x - 1.5, y - 34, 3, 9);
        for (const mx of [x - 46, x + 46]) {
            ctx.fillRect(mx - 2.5, y - 56, 5, 70);
            ctx.beginPath();
            ctx.moveTo(mx - 3, y - 56);
            ctx.lineTo(mx, y - 70);
            ctx.lineTo(mx + 3, y - 56);
            ctx.fill();
            ctx.fillRect(mx - 4, y - 36, 8, 2);
        }
    });
    // Boğaz köprüsü
    every(off, 0.04, 1500, (x) => {
        const y = groundY - 66;
        ctx.strokeStyle = g.sky === 2 ? "#ffd678" : "#b8bccf";
        ctx.lineWidth = 1.3;
        ctx.fillStyle = g.sky === 2 ? "#3a3f5c" : "#9aa0b8";
        ctx.fillRect(x - 160, y - 70, 6, 70);
        ctx.fillRect(x + 160, y - 70, 6, 70);
        ctx.fillRect(x - 320, y - 6, 640, 4);
        ctx.beginPath();
        ctx.moveTo(x - 320, y - 6);
        ctx.quadraticCurveTo(x - 240, y - 20, x - 157, y - 70);
        ctx.quadraticCurveTo(x, y + 10, x + 163, y - 70);
        ctx.quadraticCurveTo(x + 240, y - 20, x + 320, y - 6);
        ctx.stroke();
        ctx.beginPath();
        for (let k = -140; k <= 140; k += 14) {
            const cy = y - 70 + 76 * (1 - (k / 160) ** 2) * 0.95;
            ctx.moveTo(x + k, cy);
            ctx.lineTo(x + k, y - 6);
        }
        ctx.stroke();
    });
    // deniz
    const top = groundY - 70;
    ctx.fillStyle = P.sea;
    ctx.fillRect(-20, top, viewW + 40, groundY - top);
    ctx.strokeStyle = P.seaL;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
        const y = top + 4 + hash(i + 5) * (groundY - top - 26);
        const x = ((hash(i) * viewW - g.time * 10 - off * 0.1) % viewW + viewW) % viewW;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 16, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    // vapurlar
    every(off, 0.08, 900, (x, i) => {
        const vx = x + ((g.time * 12 * (i % 2 ? 1 : -1)) % 300), y = top + 20 + (i % 2) * 14;
        ctx.save();
        ctx.translate(vx, y);
        ctx.scale(0.55, 0.55);
        ctx.beginPath();
        ctx.moveTo(-70, 0);
        ctx.lineTo(70, 0);
        ctx.lineTo(60, 16);
        ctx.lineTo(-60, 16);
        ctx.closePath();
        fillOut("#f4f4f4", 2);
        rrect(-50, -18, 100, 18, 2);
        fillOut("#ffffff", 2);
        ctx.fillStyle = "#2d4b6e";
        for (let k = -42; k < 44; k += 12)
            ctx.fillRect(k, -13, 7, 7);
        rrect(-6, -40, 14, 22, 2);
        fillOut("#f2c14e", 2);
        ctx.fillStyle = OUT;
        ctx.fillRect(-6, -40, 14, 5);
        ctx.restore();
    });
}
function drawIstanbulWorld(off) {
    const P = ISKY[g.sky];
    // kıyı duvarı + korkuluk
    const wy = groundY - 22;
    ctx.fillStyle = P.wall;
    ctx.fillRect(-viewW, wy, viewW * 3, 22);
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -((off * 0.95) % 40) - 40; x < viewW + 40; x += 40) {
        ctx.moveTo(x, wy);
        ctx.lineTo(x, groundY);
    }
    ctx.moveTo(-20, wy + 11);
    ctx.lineTo(viewW + 20, wy + 11);
    ctx.stroke();
    ctx.strokeStyle = g.sky === 2 ? "#5a5a66" : "#3a3f4b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, wy - 18);
    ctx.lineTo(viewW + 20, wy - 18);
    for (let x = -((off * 0.95) % 24) - 24; x < viewW + 24; x += 24) {
        ctx.moveTo(x, wy - 18);
        ctx.lineTo(x, wy);
    }
    ctx.stroke();
    // sokak lambaları ve ağaçlar
    every(off, 0.95, 520, (x, i) => {
        if (i % 2) {
            ctx.fillStyle = "#3a3f4b";
            ctx.fillRect(x - 2, groundY - 130, 4, 130);
            ctx.beginPath();
            ctx.moveTo(x, groundY - 130);
            ctx.quadraticCurveTo(x + 4, groundY - 142, x + 16, groundY - 138);
            ctx.strokeStyle = "#3a3f4b";
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = g.sky === 2 ? "#ffe08a" : "#f4f1dc";
            ell(x + 16, groundY - 134, 6, 5);
            fillOut(ctx.fillStyle, 1.5);
            if (g.sky === 2) {
                ctx.fillStyle = "rgba(255,224,138,0.15)";
                circ(x + 16, groundY - 130, 40);
                ctx.fill();
            }
        }
        else {
            ctx.fillStyle = "#6b4a2a";
            ctx.fillRect(x - 4, groundY - 90, 8, 90);
            ctx.fillStyle = g.sky === 2 ? "#1f3a2a" : "#4f9e4c";
            circ(x, groundY - 110, 30);
            ctx.fill();
            circ(x - 22, groundY - 96, 20);
            ctx.fill();
            circ(x + 22, groundY - 96, 20);
            ctx.fill();
        }
    });
    // Arnavut kaldırımı
    ctx.fillStyle = P.ground;
    ctx.fillRect(-viewW, groundY, viewW * 3, viewH + 200);
    ctx.fillStyle = P.groundD;
    const so = off % 30;
    for (let r = 0; r < 4; r++)
        for (let x = -so - 30 + (r % 2) * 15; x < viewW + 30; x += 30) {
            rrect(x + 2, groundY + 3 + r * 11, 26, 8, 4);
            ctx.fill();
        }
}
/** İskele binası: saatli, kubbeli; tabela, afişler, simitçi ve bekleyenler */
function drawCheckpoint4(st) {
    const x0 = st.x, x1 = st.x + st.len;
    if (x1 < -200 || x0 > viewW + 200)
        return;
    const durak = ISTANBUL[st.idx];
    for (const hx of [x0 + 140, x0 + 920]) {
        if (hx > viewW + 300 || hx + 420 < -200)
            continue;
        const top = groundY - 170;
        rrect(hx, top, 420, 170, 4);
        fillOut(g.sky === 2 ? "#5a5466" : "#f0e2c8", 2.5);
        ctx.fillStyle = g.sky === 2 ? "#3a3444" : "#c0392b";
        ctx.fillRect(hx, top + 34, 420, 10);
        // çatı + kubbecikler
        ctx.beginPath();
        ctx.moveTo(hx - 16, top);
        ctx.lineTo(hx + 436, top);
        ctx.lineTo(hx + 410, top - 26);
        ctx.lineTo(hx + 10, top - 26);
        ctx.closePath();
        fillOut("#8a4a2a", 2.5);
        for (const dx of [70, 350]) {
            ctx.beginPath();
            ctx.arc(hx + dx, top - 26, 22, Math.PI, 0);
            ctx.closePath();
            fillOut("#6f8a9a", 2);
            ctx.fillStyle = OUT;
            ctx.fillRect(hx + dx - 1, top - 58, 2, 10);
        }
        // saat kulesi
        rrect(hx + 180, top - 80, 60, 60, 4);
        fillOut(g.sky === 2 ? "#5a5466" : "#f0e2c8", 2.2);
        circ(hx + 210, top - 50, 20);
        fillOut("#ffffff", 2.2);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hx + 210, top - 50);
        ctx.lineTo(hx + 210, top - 64);
        ctx.moveTo(hx + 210, top - 50);
        ctx.lineTo(hx + 220, top - 46);
        ctx.stroke();
        // kemerli kapılar
        for (const dx of [20, 340]) {
            ctx.beginPath();
            ctx.moveTo(hx + dx, groundY);
            ctx.lineTo(hx + dx, top + 90);
            ctx.arc(hx + dx + 30, top + 90, 30, Math.PI, 0);
            ctx.lineTo(hx + dx + 60, groundY);
            ctx.closePath();
            fillOut(g.sky === 2 ? "#ffd678" : "#4a3a2a", 2.2);
        }
        // tabela
        rrect(hx + 110, top + 6, 200, 26, 4);
        fillOut("#1d3f80", 2);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText(durak.ad.toLocaleUpperCase("tr"), 186, 14, "900");
        ctx.fillText(durak.ad.toLocaleUpperCase("tr"), hx + 210, top + 20);
        drawPoster(hx + 130, top + 56, 74, 100, st.idx * 3 + (hx > x0 + 500 ? 1 : 0));
        drawPoster(hx + 216, top + 56, 74, 100, st.idx * 3 + (hx > x0 + 500 ? 2 : 4));
    }
    // simitçi arabası
    for (const cx of [x0 + 660, x0 + 1440]) {
        if (cx < -100 || cx > viewW + 100)
            continue;
        rrect(cx - 30, groundY - 62, 60, 40, 4);
        fillOut("#c0392b", 2.2);
        rrect(cx - 26, groundY - 58, 52, 22, 2);
        fillOut("rgba(220,240,255,0.8)", 1.5);
        for (let i = 0; i < 4; i++) {
            circ(cx - 18 + i * 12, groundY - 46, 5);
            ctx.strokeStyle = "#c8782f";
            ctx.lineWidth = 3.5;
            ctx.stroke();
        }
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText("SİMİT", 50, 10, "900");
        ctx.fillText("SİMİT", cx, groundY - 28);
        circ(cx - 18, groundY - 10, 10);
        fillOut("#2b2b33", 2);
        circ(cx + 18, groundY - 10, 10);
        fillOut("#2b2b33", 2);
        drawFolk(cx + 44, groundY - 2, st.idx + 3, false, true, "simitci");
    }
    let k = 0;
    for (let x = x0 + 330; x < x1 - 80; x += 360, k++) {
        if (x < -30 || x > viewW + 30)
            continue;
        if (k % 2)
            drawAmca(x, groundY - 2, st.idx * 7 + k, true);
        else
            drawFolk(x, groundY - 2, st.idx * 5 + k, false, false, "turist");
    }
}
/** İstanbul engelleri */
function drawIstanbulObstacle(o) {
    const x = o.x, base = groundY;
    switch (o.kind) {
        case 0: { // balık kasası (buzlu)
            rrect(x, base - 26, 36, 26, 3);
            fillOut("#2f8fe0", 2.2);
            ctx.fillStyle = "#1f6fb8";
            ctx.fillRect(x + 4, base - 18, 28, 3);
            ctx.fillRect(x + 4, base - 10, 28, 3);
            ctx.fillStyle = "#e9f4ff";
            ell(x + 18, base - 27, 16, 4);
            ctx.fill();
            for (let i = 0; i < 3; i++) {
                ctx.save();
                ctx.translate(x + 9 + i * 9, base - 31);
                ctx.rotate(-0.5 + i * 0.4);
                ctx.beginPath();
                ctx.moveTo(-6, 0);
                ctx.quadraticCurveTo(0, -4, 6, 0);
                ctx.quadraticCurveTo(0, 3, -6, 0);
                fillOut("#cfe0ea", 1.2);
                ctx.restore();
            }
            return true;
        }
        case 1: { // sehpa üstünde simit tablası
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x + 2, base);
            ctx.lineTo(x + 12, base - 34);
            ctx.lineTo(x + 22, base);
            ctx.moveTo(x + 12, base);
            ctx.lineTo(x + 12, base - 34);
            ctx.stroke();
            ell(x + 12, base - 38, 18, 5);
            fillOut("#b07a44", 2);
            for (const [dx, dy] of [[-8, -42], [4, -42], [-2, -48], [10, -47]]) {
                circ(x + 12 + dx, base + dy, 5.5);
                ctx.strokeStyle = OUT;
                ctx.lineWidth = 5.5;
                ctx.stroke();
                ctx.strokeStyle = "#c8782f";
                ctx.lineWidth = 3.5;
                ctx.stroke();
            }
            return true;
        }
        case 2: { // kestane arabası
            rrect(x - 2, base - 30, 34, 18, 3);
            fillOut("#d8423a", 2);
            ctx.fillStyle = "#2b2b33";
            ctx.fillRect(x + 2, base - 36, 26, 6);
            ctx.fillStyle = "#7a3a1a";
            for (let i = 0; i < 5; i++) {
                circ(x + 6 + i * 5, base - 37, 2.6);
                ctx.fill();
            }
            ctx.fillStyle = "#3a3a44";
            ctx.fillRect(x + 24, base - 50, 4, 14);
            const st = (g.time * 0.9) % 1;
            ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - st)})`;
            circ(x + 26, base - 54 - st * 16, 3 + st * 4);
            ctx.fill();
            circ(x + 15, base - 8, 8);
            fillOut("#2b2b33", 2);
            return true;
        }
        case 3: { // iskele aralığı: iki vapur arası deniz, atla!
            const w = o.w;
            ctx.fillStyle = "#2a6f9e";
            ctx.fillRect(x, base - 2, w, 60);
            ctx.strokeStyle = "rgba(255,255,255,0.8)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
                const wy = base + 6 + i * 10, wo = Math.sin(g.time * 3 + i) * 4;
                ctx.moveTo(x + 6 + wo, wy);
                ctx.quadraticCurveTo(x + w / 2, wy - 5, x + w - 6 + wo, wy);
            }
            ctx.stroke();
            // iki yanda vapur küpeştesi (beyaz) ve can simidi
            for (const [ex, dir] of [[x - 26, -1], [x + w, 1]]) {
                rrect(ex, base - 30, 26, 34, 3);
                fillOut("#f4f4f4", 2);
                ctx.fillStyle = "#c0392b";
                ctx.fillRect(ex + 2, base - 4, 22, 4);
                ctx.strokeStyle = OUT;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(ex, base - 30);
                ctx.lineTo(ex + 26, base - 30);
                ctx.stroke();
                if (dir > 0) {
                    circ(ex + 13, base - 18, 7);
                    ctx.strokeStyle = OUT;
                    ctx.lineWidth = 6;
                    ctx.stroke();
                    ctx.strokeStyle = "#ff7a2a";
                    ctx.lineWidth = 4;
                    ctx.stroke();
                }
            }
            ctx.fillStyle = "#ffe15a";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            font(11, "900");
            ctx.fillText("ATLA!", x + w / 2, base - 40);
            return true;
        }
        case 4:
            drawHanging(o, 4, (i, hx, hy) => {
                const col = ["#e8433a", "#ffffff", "#2f8fe0", "#ffd23a"][(i + o.seed) % 4];
                ctx.beginPath();
                ctx.moveTo(hx - 10, hy);
                ctx.lineTo(hx + 10, hy);
                ctx.lineTo(hx + 8, hy + 30);
                ctx.lineTo(hx - 8, hy + 30);
                ctx.closePath();
                fillOut(col, 1.6);
                if (i % 2) {
                    limbO([[hx - 9, hy + 2], [hx - 14, hy + 14]], 4, col);
                    limbO([[hx + 9, hy + 2], [hx + 14, hy + 14]], 4, col);
                }
                ctx.fillStyle = "#c8955a";
                ctx.fillRect(hx - 6, hy - 3, 3, 6);
                ctx.fillRect(hx + 3, hy - 3, 3, 6);
            });
            return true;
        case 5: return drawTeaObstacle(o); // martılar
        case 7:
            drawHanging(o, 3, (i, hx, hy) => {
                ctx.strokeStyle = OUT;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(hx, hy);
                ctx.lineTo(hx, hy + 8);
                ctx.stroke();
                const col = ["#e8433a", "#2f8fe0", "#2e9e5b", "#ffd23a"][(i + o.seed) % 4];
                ell(hx, hy + 20, 10, 13);
                fillOut(col, 2);
                ctx.fillStyle = "rgba(255,255,255,0.5)";
                ell(hx - 3, hy + 16, 3, 6);
                ctx.fill();
                ctx.fillStyle = "#d9a441";
                ctx.fillRect(hx - 5, hy + 6, 10, 4);
                ctx.fillRect(hx - 2, hy + 33, 4, 4);
                if (g.sky === 2) {
                    ctx.fillStyle = "rgba(255,220,150,0.25)";
                    circ(hx, hy + 20, 22);
                    ctx.fill();
                }
            });
            return true;
        case 6:
            drawFolk(x + o.w / 2, base, o.seed, true, true, "hamal");
            return true;
        case 10:
            drawThrown(o, 3);
            return true;
    }
    return false;
}
/** Nostaljik kırmızı tramvay (Tünel–Taksim) */
function drawTram(tr) {
    const top = groundY - TRAIN_ROOF, bot = groundY;
    ctx.strokeStyle = "#5a5a66";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tr.x - 40, bot - 1);
    ctx.lineTo(tr.x + tr.len + 40, bot - 1);
    ctx.stroke();
    for (let c = 0; c < tr.cars; c++) {
        const x0 = tr.x + c * (CAR_LEN + 10);
        if (x0 > viewW + 40 || x0 + CAR_LEN < -40)
            continue;
        // tepe: pantograf
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x0 + 120, top);
        ctx.lineTo(x0 + 150, top - 40);
        ctx.lineTo(x0 + 180, top);
        ctx.moveTo(x0 + 130, top - 40);
        ctx.lineTo(x0 + 170, top - 40);
        ctx.stroke();
        rrect(x0 + 4, top, CAR_LEN - 8, bot - top - 16, 14);
        fillOut("#c0392b", 3);
        ctx.fillStyle = "#f4e3b0";
        ctx.fillRect(x0 + 6, top + 50, CAR_LEN - 12, 8);
        rrect(x0 + 10, top - 4, CAR_LEN - 20, 8, 3);
        fillOut("#a8322a", 2);
        for (let w = 0; w < 6; w++) {
            rrect(x0 + 22 + w * 44, top + 12, 34, 32, 4);
            fillOut(g.sky === 2 ? "#ffd678" : "#cfe8f6", 2);
        }
        if (c === 0) {
            rrect(x0 + 12, top + 62, 60, 12, 2);
            fillOut("#2b2233", 1.5);
            ctx.fillStyle = "#ffd23a";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("TÜNEL–TAKSİM", 56, 8, "900");
            ctx.fillText("TÜNEL–TAKSİM", x0 + 42, top + 68.5);
            circ(x0 + 10, top + 40, 5);
            fillOut(Math.floor(g.time * 8) % 2 ? "#fff7c2" : "#ffd23a", 2);
        }
        for (const wx of [x0 + 60, x0 + CAR_LEN - 60]) {
            circ(wx, bot - 10, 10);
            fillOut("#2b2b33", 2.2);
        }
    }
}
/** Simit Ağa: tekerlek gibi yuvarlanan dev simit; fesli, bıyıklı */
function drawSimit(cx, footY, t, danger, mode = 0) {
    const R = 82, r = 48, bob = mode === 2 ? 0 : Math.abs(Math.sin(t * 9)) * 5;
    const cy = footY - R - bob, rot = mode === 2 ? 0 : -t * 7;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ell(cx + 4, footY + 1, 56, 6);
    ctx.fill();
    const arm = Math.sin(t * 10);
    if (mode === 1) {
        limbO([[cx - R + 6, cy], [cx - R - 26, cy - 22]], 8, "#c8782f");
        drawMini(3, cx - R - 30, cy - 30, 0);
    }
    else if (mode === 2) {
        limbO([[cx - R + 12, cy - 40], [cx - 34, cy - R - 20]], 8, "#c8782f");
        circ(cx - 34, cy - R - 20, 8);
        fillOut("#d9904a", 2);
    }
    else
        limbO([[cx - R + 6, cy], [cx - R - 22, cy + 10 + arm * 14]], 8, "#c8782f");
    // halka
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
    ctx.fillStyle = "#c8782f";
    ctx.fill("evenodd");
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
    ctx.clip("evenodd");
    ctx.fillStyle = "#a85a20";
    ell(cx - 20, cy + 30, R, R * 0.8);
    ctx.fill();
    ctx.fillStyle = "#e09a52";
    ell(cx + 10, cy - 50, 50, 16);
    ctx.fill();
    // burgu çizgileri + susamlar (dönerek)
    ctx.strokeStyle = "rgba(120,60,20,0.55)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
        const a = rot + i * (Math.PI * 2 / 14);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.quadraticCurveTo(cx + Math.cos(a + 0.25) * (R + r) / 2, cy + Math.sin(a + 0.25) * (R + r) / 2, cx + Math.cos(a + 0.1) * R, cy + Math.sin(a + 0.1) * R);
        ctx.stroke();
    }
    ctx.fillStyle = "#f6e7b8";
    for (let i = 0; i < 46; i++) {
        const a = rot + hash(i) * Math.PI * 2, d = r + 4 + hash(i + 50) * (R - r - 8);
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(a);
        ctx.fillRect(-2, -1, 4, 2);
        ctx.restore();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    // yüz: üst halkanın üstünde
    const ey = cy - 66, focus = 2 + danger * 2;
    parisEyes = [cx - 14, cx + 18, ey];
    if (mode === 2) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3.5;
        for (const ex of [cx - 14, cx + 18]) {
            ctx.beginPath();
            ctx.arc(ex, ey + 4, 7, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
        }
    }
    else
        for (const ex of [cx - 14, cx + 18]) {
            circ(ex, ey, 9.5);
            fillOut("#fff", 2.2);
            ctx.fillStyle = OUT;
            circ(ex + focus, ey + 1, 4.6);
            ctx.fill();
            ctx.fillStyle = "#fff";
            circ(ex + focus + 1.6, ey - 1, 1.5);
            ctx.fill();
        }
    if (mode !== 2) {
        limbO([[cx - 24, ey - 12], [cx - 6, ey - 9]], 4, "#5a2a10");
        limbO([[cx + 8, ey - 9], [cx + 28, ey - 13]], 4, "#5a2a10");
    }
    // bıyık + ağız (iç kenarda)
    const open = mode === 2 ? 9 : 3 + danger * 7;
    ell(cx + 4, cy - r + 2, 11, open);
    fillOut("#5a1a1a", 2);
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 52);
    ctx.quadraticCurveTo(cx - 8, cy - 60, cx + 4, cy - 54);
    ctx.quadraticCurveTo(cx + 16, cy - 60, cx + 30, cy - 52);
    ctx.quadraticCurveTo(cx + 18, cy - 50, cx + 4, cy - 50);
    ctx.quadraticCurveTo(cx - 10, cy - 50, cx - 22, cy - 52);
    fillOut("#1c1c24", 1.5);
    // fes
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - R + 2);
    ctx.lineTo(cx - 10, cy - R - 24);
    ctx.lineTo(cx + 12, cy - R - 24);
    ctx.lineTo(cx + 16, cy - R + 2);
    ctx.closePath();
    fillOut("#c0392b", 2.2);
    limbO([[cx + 1, cy - R - 24], [cx + 14, cy - R - 18], [cx + 16 + Math.sin(t * 9) * 3, cy - R - 6]], 2, "#1c1c24");
    // ön kol
    if (mode === 2) {
        limbO([[cx + R - 12, cy - 40], [cx + 36, cy - R - 20]], 8, "#c8782f");
        circ(cx + 36, cy - R - 20, 8);
        fillOut("#d9904a", 2);
    }
    else
        limbO([[cx + R - 6, cy], [cx + R + 22, cy - 14 - arm * 12 - danger * 8]], 8, "#c8782f");
    if (mode === 1)
        speech(cx + 90, cy - R - 10, "Al simit!");
    if (mode !== 2)
        nameTag(cx, cy + R - 14, "Simit Ağa");
}
/** Galata Kulesi + martılar */
function drawGalata(x) {
    if (x > viewW + 300)
        return;
    const tx = x + 170, base = groundY;
    ctx.fillStyle = "#9a9488";
    ctx.fillRect(x - 10, base - 20, 360, 20);
    rrect(tx - 40, base - 210, 80, 210, 4);
    fillOut(g.sky === 2 ? "#6a6070" : "#d6c7a8", 3);
    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let y = base - 200; y < base; y += 14) {
        ctx.moveTo(tx - 40, y);
        ctx.lineTo(tx + 40, y);
    }
    ctx.stroke();
    for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(tx - 7, base - 60 - k * 40);
        ctx.lineTo(tx - 7, base - 76 - k * 40);
        ctx.arc(tx, base - 76 - k * 40, 7, Math.PI, 0);
        ctx.lineTo(tx + 7, base - 60 - k * 40);
        ctx.closePath();
        fillOut(g.sky === 2 ? "#ffd678" : "#4a3a2a", 1.6);
    }
    rrect(tx - 50, base - 222, 100, 14, 3);
    fillOut("#8a7a62", 2.2);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = -44; k <= 44; k += 8) {
        ctx.moveTo(tx + k, base - 222);
        ctx.lineTo(tx + k, base - 232);
    }
    ctx.moveTo(tx - 50, base - 232);
    ctx.lineTo(tx + 50, base - 232);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 44, base - 232);
    ctx.lineTo(tx, base - 300);
    ctx.lineTo(tx + 44, base - 232);
    ctx.closePath();
    fillOut("#5f6f86", 3);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(tx - 1.5, base - 316, 3, 18);
    // tabela
    rrect(x + 250, base - 110, 100, 36, 5);
    fillOut("#1d3f80", 2.2);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText("GALATA KULESİ", 92, 12, "900");
    ctx.fillText("GALATA KULESİ", x + 300, base - 92);
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(x + 296, base - 74, 7, 74);
    // kulenin çevresinde dönen martılar
    for (let i = 0; i < 4; i++) {
        const a = g.time * 1.4 + i * 1.6, gx = tx + Math.cos(a) * 90, gy = base - 250 + Math.sin(a) * 26, fl = Math.sin(g.time * 10 + i);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx - 10, gy - 4 * fl);
        ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy);
        ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 10, gy - 4 * fl);
        ctx.stroke();
    }
}
/** 4. bölüm sonu: martılar Simit Ağa'yı kaldırıp götürür */
function drawSimitEnd(pcx) {
    const s = g.slip, lift = Math.max(0, s - 0.7);
    const x = pcx + lift * 90, fy = groundY - lift * lift * 70 - lift * 40;
    // martılar: önce dalarlar, sonra fesinin üstünde kanat çırparlar
    for (let i = 0; i < 5; i++) {
        const tx = x - 60 + i * 30, ty = fy - 190 - (i % 2) * 12;
        const k = Math.min(1, s / 0.7);
        const gx = tx + (1 - k) * (300 + i * 40), gy = ty - (1 - k) * 160;
        const fl = Math.sin(g.time * 14 + i);
        ctx.save();
        ctx.translate(gx, gy);
        ctx.scale(1.4, 1.4);
        ctx.beginPath();
        ctx.moveTo(-2, -1);
        ctx.quadraticCurveTo(-8, -8 - 6 * fl, -16, -3 - 8 * fl);
        ctx.lineTo(-4, 1);
        ctx.closePath();
        fillOut("#b8c2cc", 1.4);
        ell(0, 0, 9, 4.5);
        fillOut("#ffffff", 1.8);
        circ(-8, -3, 3.6);
        fillOut("#ffffff", 1.6);
        ctx.beginPath();
        ctx.moveTo(-11, -3.4);
        ctx.lineTo(-16, -2);
        ctx.lineTo(-11, -1.4);
        ctx.closePath();
        fillOut("#ffd23a", 1);
        ctx.beginPath();
        ctx.moveTo(2, -1);
        ctx.quadraticCurveTo(8, -9 - 6 * fl, 15, -4 - 8 * fl);
        ctx.lineTo(5, 1);
        ctx.closePath();
        fillOut("#cfd8e0", 1.4);
        ctx.restore();
        if (s > 0.7) {
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(gx, gy + 6);
            ctx.lineTo(x - 20 + i * 10, fy - 150);
            ctx.stroke();
        }
    }
    ctx.save();
    ctx.translate(x, fy);
    ctx.rotate(Math.sin(g.time * 6) * 0.15 * Math.min(1, lift));
    drawSimit(0, 0, s > 0.7 ? 0 : g.time, 0.3, 0);
    ctx.restore();
    if (s > 0.8 && s < 2.6)
        speech(Math.min(viewW - 100, x + 100), Math.max(40, fy - 210), "Bırakın beni!");
}
/** Lodos: savrulan yapraklar ve gazete parçaları, sarımsı toz */
function drawLodos() {
    const L = darkLevel();
    if (L <= 0)
        return;
    ctx.fillStyle = `rgba(200, 180, 130, ${0.22 * L})`;
    ctx.fillRect(-20, -20, viewW + 40, viewH + 40);
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * L})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 26; i++) {
        const x = ((hash(i) * (viewW + 200) - g.time * 900) % (viewW + 200) + viewW + 200) % (viewW + 200) - 100, y = hash(i + 30) * groundY;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 40, y + 2);
    }
    ctx.stroke();
    for (let i = 0; i < 14; i++) {
        const x = ((hash(i + 7) * (viewW + 200) - g.time * (600 + hash(i) * 300)) % (viewW + 200) + viewW + 200) % (viewW + 200) - 100, y = 40 + hash(i + 70) * (groundY - 40) + Math.sin(g.time * 5 + i) * 14;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(g.time * 6 + i);
        ctx.globalAlpha = L;
        if (i % 3 === 0) {
            ctx.fillStyle = "#f4f1e6";
            ctx.fillRect(-8, -6, 16, 12);
            ctx.fillStyle = "#888";
            ctx.fillRect(-6, -3, 12, 1.5);
            ctx.fillRect(-6, 1, 9, 1.5);
        }
        else {
            ctx.fillStyle = i % 2 ? "#e8a33a" : "#c0702a";
            ell(0, 0, 6, 3);
            ctx.fill();
        }
        ctx.restore();
    }
    ctx.globalAlpha = 1;
}
// =====================================================================
// ---------- 5. bölüm: Kapadokya ----------
// Peri bacaları, kaya evler, gökyüzünde sıcak hava balonları
// =====================================================================
const KPSKY = [
    { top: "#6fb3e8", bot: "#fde2b8", cloud: "rgba(255,255,255,0.7)", far: "#d8a77a", far2: "#c98c62", rock: "#ecd2a8", rockD: "#d4b080", cap: "#7a5a44", ground: "#dcc08e", groundD: "#c4a473", tree: "#7a9a4a" },
    { top: "#4a3f8c", bot: "#ff9e6a", cloud: "rgba(255,190,160,0.65)", far: "#a86a62", far2: "#8e5a58", rock: "#f0b890", rockD: "#d09070", cap: "#5a3a3a", ground: "#d9a982", groundD: "#bd8c68", tree: "#5f7a40" },
    { top: "#0a1028", bot: "#2a3060", cloud: "rgba(120,140,180,0.25)", far: "#2c2a40", far2: "#262438", rock: "#5a5266", rockD: "#48425a", cap: "#2a2434", ground: "#4a4452", groundD: "#3a3644", tree: "#22342a" },
];
const BALLOON_COLS = [["#e8433a", "#ffd23a"], ["#2f8fe0", "#ffffff"], ["#7cf29a", "#2e9e5b"], ["#ff7a2a", "#8e44ad"], ["#e85d75", "#ffe08a"]];
/** Sıcak hava balonu (cx, cy: zarfın ortası) */
function drawBalloon(cx, cy, r, ci, line = 2) {
    const [a, b] = BALLOON_COLS[ci % BALLOON_COLS.length];
    const bTop = cy + r * 1.05;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = Math.max(0.8, line * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.32, cy + r * 0.92);
    ctx.lineTo(cx - r * 0.16, bTop + r * 0.35);
    ctx.moveTo(cx + r * 0.32, cy + r * 0.92);
    ctx.lineTo(cx + r * 0.16, bTop + r * 0.35);
    ctx.stroke();
    rrect(cx - r * 0.18, bTop + r * 0.32, r * 0.36, r * 0.26, r * 0.04);
    fillOut("#a8743a", line * 0.7);
    const path = () => { ctx.beginPath(); ctx.moveTo(cx - r * 0.34, cy + r * 0.92); ctx.bezierCurveTo(cx - r * 1.25, cy + r * 0.2, cx - r * 1.0, cy - r * 1.05, cx, cy - r * 1.05); ctx.bezierCurveTo(cx + r * 1.0, cy - r * 1.05, cx + r * 1.25, cy + r * 0.2, cx + r * 0.34, cy + r * 0.92); ctx.closePath(); };
    path();
    ctx.fillStyle = a;
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = b;
    for (let k = -2; k <= 2; k += 2) {
        ctx.beginPath();
        ctx.ellipse(cx + k * r * 0.33, cy, r * 0.14, r * 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ell(cx - r * 0.35, cy - r * 0.45, r * 0.2, r * 0.35, -0.3);
    ctx.fill();
    ctx.restore();
    path();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = line;
    ctx.stroke();
}
function drawKapadokyaSky() {
    const P = KPSKY[g.sky];
    drawSimpleSky(P);
    const off = g.bgOff;
    // gökte süzülen balonlar
    for (let i = 0; i < 9; i++) {
        const par = 0.015 + hash(i) * 0.03;
        const x = ((hash(i + 3) * (viewW + 300) - off * par + g.time * 4) % (viewW + 300) + viewW + 300) % (viewW + 300) - 150;
        const y = 30 + hash(i + 11) * 110 + Math.sin(g.time * 0.6 + i) * 5;
        drawBalloon(x, y, 9 + hash(i + 20) * 14, i, 1.6);
    }
    // uzak plato
    for (const [par, base, amp, col] of [[0.02, 120, 25, P.far], [0.05, 80, 30, P.far2]]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-20, groundY);
        const o = off * par;
        for (let x = -20; x <= viewW + 20; x += 16) {
            const n = Math.sin((x + o) * 0.006) + 0.5 * Math.sin((x + o) * 0.021);
            ctx.lineTo(x, groundY - base - amp * Math.max(-0.3, Math.min(0.7, n)));
        }
        ctx.lineTo(viewW + 20, groundY);
        ctx.closePath();
        ctx.fill();
    }
}
/** Peri bacası: koni gövde + koyu şapka taşı */
function drawFairy(x, base, h, w, P) {
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.quadraticCurveTo(x - w * 0.5, base - h * 0.5, x - w * 0.28, base - h);
    ctx.lineTo(x + w * 0.28, base - h);
    ctx.quadraticCurveTo(x + w * 0.5, base - h * 0.5, x + w, base);
    ctx.closePath();
    fillOut(P.rock, 2.2);
    ctx.fillStyle = P.rockD;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.1, base - h * 0.95);
    ctx.quadraticCurveTo(x + w * 0.45, base - h * 0.5, x + w * 0.9, base);
    ctx.lineTo(x + w * 0.3, base);
    ctx.closePath();
    ctx.fill();
    ell(x, base - h - 4, w * 0.5, w * 0.24);
    fillOut(P.cap, 2);
    if (h > 90) {
        ctx.fillStyle = OUT;
        ctx.beginPath();
        ctx.arc(x - w * 0.1, base - h * 0.45, 5, Math.PI, 0);
        ctx.lineTo(x - w * 0.1 + 5, base - h * 0.45 + 9);
        ctx.lineTo(x - w * 0.1 - 5, base - h * 0.45 + 9);
        ctx.fill();
    }
}
function drawKapadokyaWorld(off) {
    const P = KPSKY[g.sky];
    every(off, 0.3, 170, (x, i) => { if (hash(i * 7) < 0.3)
        return; drawFairy(x + hash(i) * 60, groundY - 8, 70 + hash(i + 5) * 90, 22 + hash(i + 9) * 14, P); });
    every(off, 0.6, 640, (x, i) => {
        // oyma kaya ev
        if (hash(i * 3 + 1) < 0.4)
            return;
        ctx.beginPath();
        ctx.moveTo(x - 90, groundY);
        ctx.quadraticCurveTo(x - 80, groundY - 130, x, groundY - 140);
        ctx.quadraticCurveTo(x + 80, groundY - 130, x + 90, groundY);
        ctx.closePath();
        fillOut(P.rock, 2.5);
        for (const [dx, dy] of [[-40, -70], [20, -96], [36, -50], [-10, -110]]) {
            ctx.beginPath();
            ctx.moveTo(x + dx - 7, groundY + dy + 14);
            ctx.lineTo(x + dx - 7, groundY + dy);
            ctx.arc(x + dx, groundY + dy, 7, Math.PI, 0);
            ctx.lineTo(x + dx + 7, groundY + dy + 14);
            ctx.closePath();
            ctx.fillStyle = g.sky === 2 ? "#ffd678" : "#4a3428";
            ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(x - 12, groundY);
        ctx.lineTo(x - 12, groundY - 26);
        ctx.arc(x, groundY - 26, 12, Math.PI, 0);
        ctx.lineTo(x + 12, groundY);
        ctx.closePath();
        fillOut("#6b4a2a", 2);
    });
    every(off, 0.9, 300, (x, i) => {
        if (hash(i * 5) < 0.5)
            return;
        ctx.fillStyle = "#6b4a2a";
        ctx.fillRect(x - 3, groundY - 40, 6, 40);
        ctx.fillStyle = P.tree;
        circ(x, groundY - 50, 20);
        ctx.fill();
        circ(x - 14, groundY - 40, 13);
        ctx.fill();
        circ(x + 14, groundY - 40, 13);
        ctx.fill();
        ctx.fillStyle = "#ff9e3a";
        for (let k = 0; k < 4; k++) {
            circ(x - 10 + hash(i + k) * 20, groundY - 56 + hash(i * 2 + k) * 18, 2.5);
            ctx.fill();
        } // kayısı
    });
    ctx.fillStyle = P.ground;
    ctx.fillRect(-viewW, groundY, viewW * 3, viewH + 200);
    ctx.fillStyle = P.groundD;
    ctx.fillRect(-viewW, groundY + 26, viewW * 3, viewH + 200);
    const po = off % 90;
    ctx.fillStyle = P.groundD;
    for (let x = -po - 90; x < viewW + 90; x += 90) {
        ell(x + 20, groundY + 9, 4, 2);
        ctx.fill();
        ell(x + 60, groundY + 17, 6, 2.5);
        ctx.fill();
    }
}
function drawCheckpoint5(st) {
    const x0 = st.x, x1 = st.x + st.len;
    if (x1 < -200 || x0 > viewW + 200)
        return;
    const P = KPSKY[g.sky], durak = KAPADOKYA[st.idx];
    for (const hx of [x0 + 150, x0 + 940]) {
        if (hx > viewW + 300 || hx + 400 < -200)
            continue;
        // büyük oyma kaya: kapılar, pencereler, ahşap balkon
        ctx.beginPath();
        ctx.moveTo(hx, groundY);
        ctx.lineTo(hx + 10, groundY - 150);
        ctx.quadraticCurveTo(hx + 200, groundY - 230, hx + 390, groundY - 150);
        ctx.lineTo(hx + 400, groundY);
        ctx.closePath();
        fillOut(P.rock, 3);
        ctx.fillStyle = P.rockD;
        ctx.beginPath();
        ctx.moveTo(hx + 300, groundY);
        ctx.lineTo(hx + 330, groundY - 160);
        ctx.quadraticCurveTo(hx + 370, groundY - 160, hx + 390, groundY - 150);
        ctx.lineTo(hx + 400, groundY);
        ctx.closePath();
        ctx.fill();
        for (const [dx, dy, w] of [[40, -110, 26], [330, -110, 26], [60, -160, 18], [300, -160, 18]]) {
            ctx.beginPath();
            ctx.moveTo(hx + dx, groundY + dy + 30);
            ctx.lineTo(hx + dx, groundY + dy);
            ctx.arc(hx + dx + w / 2, groundY + dy, w / 2, Math.PI, 0);
            ctx.lineTo(hx + dx + w, groundY + dy + 30);
            ctx.closePath();
            fillOut(g.sky === 2 ? "#ffd678" : "#4a3428", 2);
        }
        for (const dx of [40, 330]) {
            ctx.beginPath();
            ctx.moveTo(hx + dx, groundY);
            ctx.lineTo(hx + dx, groundY - 50);
            ctx.arc(hx + dx + 15, groundY - 50, 15, Math.PI, 0);
            ctx.lineTo(hx + dx + 30, groundY);
            ctx.closePath();
            fillOut("#6b4a2a", 2);
        }
        // afiş panosu
        rrect(hx + 120, groundY - 150, 166, 112, 6);
        fillOut("#8a5a32", 2.5);
        drawPoster(hx + 128, groundY - 142, 72, 96, st.idx * 3 + (hx > x0 + 500 ? 1 : 0));
        drawPoster(hx + 206, groundY - 142, 72, 96, st.idx * 3 + (hx > x0 + 500 ? 2 : 4));
        ctx.fillStyle = "#6b4a2a";
        ctx.fillRect(hx + 140, groundY - 38, 8, 38);
        ctx.fillRect(hx + 258, groundY - 38, 8, 38);
    }
    for (const sx of [x0 + 560, x0 + 1340]) {
        if (sx > viewW + 120 || sx + 220 < -120)
            continue;
        const sy = groundY - 178;
        ctx.fillStyle = "#5a3a22";
        ctx.fillRect(sx + 18, sy + 30, 8, 148);
        ctx.fillRect(sx + 194, sy + 30, 8, 148);
        rrect(sx, sy, 220, 46, 6);
        ctx.fillStyle = "#6b3e1f";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText(durak.ad, 196, 17);
        ctx.fillText(durak.ad, sx + 110, sy + 17);
        fitText(durak.hat, 120, 11, "700");
        ctx.fillText(durak.hat, sx + 110, sy + 35);
    }
    let k = 0;
    for (let x = x0 + 330; x < x1 - 80; x += 380, k++) {
        if (x < -30 || x > viewW + 30)
            continue;
        if (k % 2)
            drawAmca(x, groundY - 2, st.idx * 7 + k, true);
        else
            drawFolk(x, groundY - 2, st.idx * 5 + k, false, false, "turist");
    }
}
function drawPot(cx, base, s, col) {
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, base - 22 * s);
    ctx.quadraticCurveTo(cx - 16 * s, base - 14 * s, cx - 8 * s, base);
    ctx.lineTo(cx + 8 * s, base);
    ctx.quadraticCurveTo(cx + 16 * s, base - 14 * s, cx + 6 * s, base - 22 * s);
    ctx.closePath();
    fillOut(col, 1.8);
    rrect(cx - 7 * s, base - 26 * s, 14 * s, 5 * s, 2);
    fillOut(col, 1.5);
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * s, base - 12 * s);
    ctx.lineTo(cx + 9 * s, base - 12 * s);
    ctx.stroke();
}
function drawKapadokyaObstacle(o) {
    const x = o.x, base = groundY;
    const P = KPSKY[g.sky];
    switch (o.kind) {
        case 0: { // kırık çömlek
            ctx.beginPath();
            ctx.moveTo(x + 4, base);
            ctx.quadraticCurveTo(x - 4, base - 22, x + 8, base - 26);
            ctx.lineTo(x + 13, base - 18);
            ctx.lineTo(x + 18, base - 27);
            ctx.lineTo(x + 23, base - 20);
            ctx.lineTo(x + 30, base - 26);
            ctx.quadraticCurveTo(x + 40, base - 20, x + 32, base);
            ctx.closePath();
            fillOut("#b5562a", 2.2);
            ctx.fillStyle = "#8a3a18";
            ell(x + 19, base - 22, 9, 2.5);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x + 36, base);
            ctx.lineTo(x + 42, base - 7);
            ctx.lineTo(x + 46, base);
            ctx.closePath();
            fillOut("#b5562a", 1.5);
            return true;
        }
        case 1:
            drawFairy(x + 12, base, 48, 14, P);
            return true;
        case 2: { // çömlekçi tezgahı
            rrect(x - 4, base - 22, 38, 6, 2);
            fillOut("#8a5a32", 2);
            ctx.fillStyle = "#6b4a2a";
            ctx.fillRect(x, base - 16, 4, 16);
            ctx.fillRect(x + 26, base - 16, 4, 16);
            drawPot(x + 6, base - 22, 0.6, "#c0703a");
            drawPot(x + 22, base - 22, 0.75, "#a8562a");
            return true;
        }
        case 3: { // iki tüf kaya
            for (const [dx, w, h] of [[0, 34, 28], [38, 34, 24]]) {
                ctx.beginPath();
                ctx.moveTo(x + dx, base);
                ctx.quadraticCurveTo(x + dx - 2, base - h, x + dx + w / 2, base - h);
                ctx.quadraticCurveTo(x + dx + w + 2, base - h, x + dx + w, base);
                ctx.closePath();
                fillOut(P.rock, 2.2);
                ctx.fillStyle = P.rockD;
                ell(x + dx + w * 0.65, base - h * 0.4, w * 0.25, h * 0.3);
                ctx.fill();
            }
            return true;
        }
        case 6: { // ATV: hızla gelen dört tekerlekli
            const cx = x + o.w / 2, b = Math.abs(Math.sin(g.time * 18)) * 2;
            ctx.fillStyle = "rgba(0,0,0,0.2)";
            ell(cx, base, 24, 3);
            ctx.fill();
            ctx.save();
            ctx.translate(0, -b);
            circ(cx - 14, base - 9, 9);
            fillOut("#2b2b33", 2.2);
            circ(cx + 14, base - 9, 9);
            fillOut("#2b2b33", 2.2);
            rrect(cx - 22, base - 26, 44, 12, 5);
            fillOut("#ff7a2a", 2.2);
            rrect(cx - 4, base - 30, 16, 6, 3);
            fillOut("#2b2b33", 1.5);
            ctx.restore();
            // sürücü (sola bakar)
            ctx.save();
            ctx.translate(cx, base - 26 - b);
            ctx.scale(-1, 1);
            limbO([[-2, -2], [-10, 6]], 5, "#3d3d48");
            rrect(-8, -26, 16, 22, 6);
            fillOut("#2f8fe0", 2);
            limbO([[2, -20], [14, -12]], 4, "#2f8fe0");
            circ(1, -33, 8);
            fillOut("#ffd23a", 2);
            ctx.fillStyle = "#2d4b6e";
            ctx.fillRect(2, -36, 8, 5);
            ctx.restore();
            if (Math.random() < 0.3)
                burst(cx + 24, base - 4, 1, { colors: ["rgba(200,170,120,0.7)"], speed: 50, up: 0.8, kind: 0, life: 0.5, grav: 80, vx: 80 });
            return true;
        }
        case 4: { // alçaktan geçen balon sepeti (iplerle balona bağlı)
            const bottom = base - o.h, cx = x + o.w / 2, sw = Math.sin(g.time * 1.6 + o.seed) * 2;
            drawBalloon(cx + sw, bottom - 200, 70, o.seed, 2.5);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - 24 + sw, bottom - 130);
            ctx.lineTo(x + 2, bottom - 34);
            ctx.moveTo(cx + 24 + sw, bottom - 130);
            ctx.lineTo(x + o.w - 2, bottom - 34);
            ctx.stroke();
            rrect(x, bottom - 34, o.w, 34, 5);
            fillOut("#a8743a", 2.5);
            ctx.strokeStyle = "#7a5228";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let k = 6; k < o.w; k += 7) {
                ctx.moveTo(x + k, bottom - 32);
                ctx.lineTo(x + k, bottom - 2);
            }
            ctx.stroke();
            ctx.fillStyle = "#ffe15a";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            font(10, "900");
            ctx.fillText("EĞİL!", cx, bottom - 17);
            return true;
        }
        case 5:
            drawFlock(o, false);
            return true;
        case 7: { // taş kemer: tepeden sarkan kaya
            const bottom = base - o.h;
            ctx.beginPath();
            ctx.moveTo(x - 30, bottom - 260);
            ctx.lineTo(x - 26, bottom - 30);
            ctx.quadraticCurveTo(x - 10, bottom + 2, x + o.w / 2, bottom);
            ctx.quadraticCurveTo(x + o.w + 10, bottom + 2, x + o.w + 26, bottom - 30);
            ctx.lineTo(x + o.w + 30, bottom - 260);
            ctx.closePath();
            fillOut(P.rock, 2.5);
            ctx.fillStyle = P.rockD;
            ell(x + o.w * 0.7, bottom - 40, 18, 22);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + o.w / 2, bottom - 60, 14, Math.PI, 0);
            ctx.lineTo(x + o.w / 2 + 14, bottom - 44);
            ctx.lineTo(x + o.w / 2 - 14, bottom - 44);
            ctx.closePath();
            ctx.fillStyle = "#4a3428";
            ctx.fill();
            return true;
        }
        case 10:
            drawThrown(o, 4);
            return true;
    }
    return false;
}
/** Yere yakın süzülen balon sepeti konvoyu: zıplayıp sepetlerin üstünden gidilir */
function drawBalloonTrain(tr) {
    const top = groundY - TRAIN_ROOF;
    for (let c = 0; c < tr.cars; c++) {
        const x0 = tr.x + c * (CAR_LEN + 10);
        if (x0 > viewW + 200 || x0 + CAR_LEN < -200)
            continue;
        const bob = Math.sin(g.time * 2 + c) * 2;
        for (const k of [0, 1]) {
            const bx = x0 + 10 + k * 145, cx = bx + 67;
            drawBalloon(cx, top - 130 + bob, 74, c * 2 + k + 1, 2.5);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - 26, top - 52 + bob);
            ctx.lineTo(bx + 4, top);
            ctx.moveTo(cx + 26, top - 52 + bob);
            ctx.lineTo(bx + 130, top);
            ctx.stroke();
            // brülör alevi
            ctx.fillStyle = Math.floor(g.time * 12 + k) % 2 ? "#ffd23a" : "#ff7a2a";
            ell(cx, top - 46 + bob, 5, 9);
            ctx.fill();
            ctx.fillStyle = "rgba(0,0,0,0.18)";
            ell(cx, groundY, 60, 5);
            ctx.fill();
            rrect(bx, top, 134, 66, 6);
            fillOut("#a8743a", 3);
            ctx.strokeStyle = "#7a5228";
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let y = top + 10; y < top + 64; y += 9) {
                ctx.moveTo(bx + 4, y);
                ctx.lineTo(bx + 130, y);
            }
            ctx.stroke();
            rrect(bx - 2, top - 3, 138, 8, 3);
            fillOut("#6b4a2a", 2);
            if (k === 0 && c === 0) {
                drawFolk(bx + 30, top + 2, 2, false, true, "turist");
            }
        }
    }
}
/** Testi Paşa: dev çömlek, ağzı hamurla kapalı, fokur fokur buhar */
function testiBody(cx, cy) {
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 70);
    ctx.bezierCurveTo(cx - 20, cy - 56, cx - 66, cy - 52, cx - 64, cy + 2);
    ctx.bezierCurveTo(cx - 62, cy + 52, cx - 30, cy + 70, cx, cy + 70);
    ctx.bezierCurveTo(cx + 30, cy + 70, cx + 62, cy + 52, cx + 64, cy + 2);
    ctx.bezierCurveTo(cx + 66, cy - 52, cx + 20, cy - 56, cx + 18, cy - 70);
    ctx.closePath();
}
function drawTesti(cx, footY, t, danger, mode = 0) {
    const bob = mode === 2 ? Math.abs(Math.sin(t * 14)) * 4 : Math.abs(Math.sin(t * 9)) * 7;
    const cy = footY - 96 - bob;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ell(cx + 4, footY + 1, 50, 6);
    ctx.fill();
    const ls = mode === 2 ? 0 : Math.sin(t * 12) * 10;
    limbO([[cx - 18, cy + 60], [cx - 18 + ls, footY - 5]], 9, "#8a3a18");
    limbO([[cx + 18, cy + 60], [cx + 18 - ls, footY - 5]], 9, "#a8461e");
    for (const fx of [cx - 12 + ls, cx + 24 - ls]) {
        ell(fx, footY - 4, 12, 5);
        fillOut("#5a2a10", 2);
    }
    const arm = Math.sin(t * 10);
    if (mode === 1) {
        limbO([[cx - 56, cy], [cx - 90, cy - 22]], 8, "#a8461e");
        drawMini(4, cx - 94, cy - 32, 0.3);
    }
    else if (mode === 2) {
        limbO([[cx - 50, cy - 20], [cx - 34, cy - 118]], 8, "#a8461e");
        circ(cx - 34, cy - 118, 8);
        fillOut("#c0703a", 2);
    }
    else
        limbO([[cx - 56, cy], [cx - 84, cy + 20 + arm * 12]], 8, "#a8461e");
    // kulplar
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(cx - 52, cy - 30, 16, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 52, cy - 30, 16, Math.PI * 1.5, Math.PI * 0.4);
    ctx.stroke();
    ctx.strokeStyle = "#b5562a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx - 52, cy - 30, 16, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 52, cy - 30, 16, Math.PI * 1.5, Math.PI * 0.4);
    ctx.stroke();
    testiBody(cx, cy);
    ctx.fillStyle = "#c0703a";
    ctx.fill();
    ctx.save();
    testiBody(cx, cy);
    ctx.clip();
    ctx.fillStyle = "#9a4a22";
    ell(cx - 30, cy + 40, 60, 50);
    ctx.fill();
    ctx.fillStyle = "#d9905a";
    ell(cx + 16, cy - 24, 20, 34, 0.2);
    ctx.fill();
    ctx.fillStyle = "rgba(40,20,10,0.45)";
    ell(cx, cy + 78, 70, 22);
    ctx.fill(); // fırın isi
    ctx.strokeStyle = "#f4e3b0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy + 30);
    ctx.lineTo(cx + 70, cy + 30);
    ctx.stroke();
    ctx.restore();
    testiBody(cx, cy);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // boyun ağzı: hamurla mühürlü
    rrect(cx - 24, cy - 82, 48, 14, 5);
    fillOut("#c0703a", 2.5);
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 82);
    ctx.quadraticCurveTo(cx, cy - 98, cx + 22, cy - 82);
    ctx.closePath();
    fillOut("#f4e3b0", 2);
    ctx.strokeStyle = "#9a4a22";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 90);
    ctx.lineTo(cx + 2, cy - 84);
    ctx.lineTo(cx + 8, cy - 92);
    ctx.stroke(); // çatlak
    for (let i = 0; i < 3; i++) {
        const p = (t * 0.9 + i / 3) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - p)})`;
        circ(cx - 6 + i * 8 + Math.sin(p * 6 + i) * 6, cy - 96 - p * 40, 4 + p * 8);
        ctx.fill();
    }
    // yüz
    const ey = cy - 30, focus = 2 + danger * 2;
    parisEyes = [cx - 6, cx + 26, ey];
    if (mode === 2) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3.5;
        for (const ex of [cx - 6, cx + 26]) {
            ctx.beginPath();
            ctx.arc(ex, ey + 4, 8, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
        }
    }
    else
        for (const ex of [cx - 6, cx + 26]) {
            circ(ex, ey, 11);
            fillOut("#fff", 2.2);
            ctx.fillStyle = OUT;
            circ(ex + focus, ey + 1, 5.5);
            ctx.fill();
            ctx.fillStyle = "#fff";
            circ(ex + focus + 2, ey - 1.5, 1.8);
            ctx.fill();
        }
    if (mode !== 2) {
        limbO([[cx - 18, ey - 15], [cx + 2, ey - 11]], 4.5, "#3a1a08");
        limbO([[cx + 16, ey - 11], [cx + 38, ey - 16]], 4.5, "#3a1a08");
    }
    const open = mode === 2 ? 11 : 4 + danger * 9;
    ell(cx + 12, cy + 4, 14, open);
    fillOut("#5a1a1a", 2.2);
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 8);
    ctx.quadraticCurveTo(cx, cy - 16, cx + 12, cy - 9);
    ctx.quadraticCurveTo(cx + 24, cy - 16, cx + 40, cy - 8);
    ctx.quadraticCurveTo(cx + 26, cy - 4, cx + 12, cy - 5);
    ctx.quadraticCurveTo(cx - 2, cy - 4, cx - 14, cy - 8);
    fillOut("#1c1c24", 1.5);
    if (mode === 2) {
        limbO([[cx + 50, cy - 20], [cx + 36, cy - 118]], 8, "#c0703a");
        circ(cx + 36, cy - 118, 8);
        fillOut("#c0703a", 2);
    }
    else
        limbO([[cx + 56, cy], [cx + 84, cy - 12 - arm * 12 - danger * 8]], 8, "#c0703a");
    if (mode === 1)
        speech(cx + 92, cy - 100, "Al çömlek!");
    if (mode !== 2)
        nameTag(cx, cy + 50, "Testi Paşa");
}
/** Balon kalkış alanı: yerde şişirilmiş balon, yanında bayrak ve tabela */
function drawBalloonField(x) {
    if (x > viewW + 400)
        return;
    const bx = x + 60, bot = groundY - balloonRise();
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ell(bx + 50, groundY, 70 - Math.min(50, balloonRise() * 0.2), 6);
    ctx.fill();
    drawBalloon(bx + 50, bot - 190, 92, 0, 3);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + 18, bot - 96);
    ctx.lineTo(bx + 4, bot - 50);
    ctx.moveTo(bx + 82, bot - 96);
    ctx.lineTo(bx + 96, bot - 50);
    ctx.stroke();
    ctx.fillStyle = Math.floor(g.time * 12) % 2 ? "#ffd23a" : "#ff7a2a";
    ell(bx + 50, bot - 92, 7, g.win >= 1.2 && g.win < 2.2 ? 18 : 8);
    ctx.fill();
    // tabela
    const sx = x + 250;
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(sx + 46, groundY - 90, 7, 90);
    rrect(sx, groundY - 124, 100, 36, 5);
    fillOut("#6b3e1f", 2.5);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText("BALON TURU", 90, 13, "900");
    ctx.fillText("BALON TURU", sx + 50, groundY - 106);
}
/** Sepetin önü (koşucu içindeyken onun önüne çizilir) */
function drawBalloonBasketFront(x) {
    const bx = x + 60, bot = groundY - balloonRise();
    rrect(bx, bot - 50, 100, 50, 6);
    fillOut("#a8743a", 3);
    ctx.strokeStyle = "#7a5228";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = bot - 42; y < bot; y += 8) {
        ctx.moveTo(bx + 4, y);
        ctx.lineTo(bx + 96, y);
    }
    ctx.stroke();
    rrect(bx - 2, bot - 53, 104, 7, 3);
    fillOut("#6b4a2a", 2);
}
/** Testi Paşa'nın kırık hali: alt yarısı yerde, parçalar etrafta */
function drawBrokenTesti(x) {
    const base = groundY;
    ctx.beginPath();
    ctx.moveTo(x - 60, base - 40);
    ctx.bezierCurveTo(x - 62, base - 6, x - 30, base, x, base);
    ctx.bezierCurveTo(x + 30, base, x + 62, base - 6, x + 60, base - 40);
    ctx.lineTo(x + 44, base - 52);
    ctx.lineTo(x + 30, base - 38);
    ctx.lineTo(x + 14, base - 58);
    ctx.lineTo(x, base - 42);
    ctx.lineTo(x - 18, base - 60);
    ctx.lineTo(x - 32, base - 40);
    ctx.lineTo(x - 46, base - 54);
    ctx.closePath();
    fillOut("#c0703a", 3);
    ctx.fillStyle = "#9a4a22";
    ell(x, base - 44, 50, 6);
    ctx.fill();
    // içinden taşan kebap: et, domates, biber
    for (let i = 0; i < 6; i++) {
        ctx.fillStyle = ["#7a3a1a", "#e8433a", "#2e9e5b"][i % 3];
        circ(x - 40 + i * 16, base - 52 + (i % 2) * 4, 6);
        ctx.fill();
    }
    // yüz (sersem)
    for (const ex of [x - 14, x + 16]) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ex - 5, base - 30);
        ctx.lineTo(ex + 5, base - 22);
        ctx.moveTo(ex + 5, base - 30);
        ctx.lineTo(ex - 5, base - 22);
        ctx.stroke();
    }
    ell(x, base - 12, 8, 4);
    fillOut("#5a1a1a", 1.8);
    for (const [dx, dy, r] of [[-90, -6, 0.4], [80, -4, -0.6], [110, -8, 1.2], [-70, -16, 2.1]]) {
        ctx.save();
        ctx.translate(x + dx, base + dy);
        ctx.rotate(r);
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(0, -8);
        ctx.lineTo(12, -2);
        ctx.lineTo(6, 4);
        ctx.closePath();
        fillOut("#c0703a", 1.8);
        ctx.restore();
    }
    drawDizzy(x, base - 80);
}
/** Yeraltı şehri: taş tünel çerçevesi (karanlığın üstüne) */
function drawUnderground() {
    const L = darkLevel();
    if (L <= 0)
        return;
    ctx.globalAlpha = Math.min(1, L * 1.1);
    ctx.fillStyle = "#3a2e28";
    ctx.beginPath();
    ctx.rect(-20, -20, viewW + 40, viewH + 40);
    ctx.moveTo(viewW + 10, groundY + 30);
    ctx.lineTo(viewW + 10, 90);
    ctx.quadraticCurveTo(viewW / 2, -40, -10, 90);
    ctx.lineTo(-10, groundY + 30);
    ctx.closePath();
    ctx.fill("evenodd");
    ctx.strokeStyle = "#5a4a40";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 90);
    ctx.quadraticCurveTo(viewW / 2, -40, viewW + 10, 90);
    ctx.stroke();
    // duvardaki meşaleler
    for (const mx of [80, viewW - 90]) {
        ctx.fillStyle = "#6b4a2a";
        ctx.fillRect(mx - 2, 120, 4, 20);
        ctx.fillStyle = Math.floor(g.time * 10) % 2 ? "#ffd23a" : "#ff7a2a";
        ell(mx, 114, 5, 9);
        ctx.fill();
        ctx.fillStyle = "rgba(255,180,80,0.18)";
        circ(mx, 116, 40);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}
// =====================================================================
// ---------- 6. bölüm: Gaziantep – Şanlıurfa ----------
// Sıcak ova, kale, fıstık bahçeleri, Harran kümbet evleri, taş çarşı kemerleri
// =====================================================================
const GSKY = [
    { top: "#7cb8e0", bot: "#fbe7b5", cloud: "rgba(255,255,255,0.55)", far: "#d6b57e", far2: "#c4a06a", stone: "#e3c89a", stoneD: "#c9a874", tree: "#6f8f3a", ground: "#e0c58f", groundD: "#c9ab74" },
    { top: "#5a3f86", bot: "#ffa95e", cloud: "rgba(255,190,150,0.6)", far: "#b9805a", far2: "#a06a4a", stone: "#e8b884", stoneD: "#c99464", tree: "#5a7a34", ground: "#ddb07e", groundD: "#c29462" },
    { top: "#0a1028", bot: "#2c2c58", cloud: "rgba(120,140,180,0.25)", far: "#2e2a40", far2: "#28243a", stone: "#5e5670", stoneD: "#4a445e", tree: "#22342a", ground: "#4e4858", groundD: "#3e3a48" },
];
function drawGuneydoguSky() {
    const P = GSKY[g.sky];
    drawSimpleSky(P, 50);
    const off = g.bgOff;
    // ova tepeleri
    ctx.fillStyle = P.far;
    ctx.beginPath();
    ctx.moveTo(-20, groundY);
    for (let x = -20; x <= viewW + 20; x += 16)
        ctx.lineTo(x, groundY - 70 - 20 * Math.sin((x + off * 0.02) * 0.007));
    ctx.lineTo(viewW + 20, groundY);
    ctx.closePath();
    ctx.fill();
    // kale (höyük üstünde)
    every(off, 0.03, 1300, (x) => {
        ctx.fillStyle = P.far2;
        ctx.beginPath();
        ctx.moveTo(x - 120, groundY - 60);
        ctx.quadraticCurveTo(x, groundY - 150, x + 120, groundY - 60);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x - 60, groundY - 150, 120, 30);
        for (let k = -60; k < 60; k += 14)
            ctx.fillRect(x + k, groundY - 158, 8, 8);
        for (const tx of [x - 66, x + 50]) {
            ctx.fillRect(tx, groundY - 170, 18, 50);
            for (let k = 0; k < 3; k++)
                ctx.fillRect(tx + k * 6, groundY - 176, 4, 6);
        }
    });
    // Harran kümbet evleri
    every(off, 0.06, 900, (x, i) => {
        if (hash(i) < 0.4)
            return;
        ctx.fillStyle = P.far2;
        for (let k = 0; k < 5; k++) {
            const hx = x + k * 26;
            ctx.beginPath();
            ctx.moveTo(hx - 13, groundY - 60);
            ctx.quadraticCurveTo(hx - 12, groundY - 92, hx, groundY - 98);
            ctx.quadraticCurveTo(hx + 12, groundY - 92, hx + 13, groundY - 60);
            ctx.closePath();
            ctx.fill();
        }
    });
}
function drawGuneydoguWorld(off) {
    const P = GSKY[g.sky];
    // fıstık bahçesi sıraları
    every(off, 0.35, 90, (x, i) => {
        const y = groundY - 30 - (i % 2) * 8;
        ctx.fillStyle = "#6b4a2a";
        ctx.fillRect(x - 2, y - 10, 4, 12);
        ctx.fillStyle = P.tree;
        circ(x, y - 18, 15);
        ctx.fill();
        circ(x - 10, y - 10, 10);
        ctx.fill();
        circ(x + 10, y - 10, 10);
        ctx.fill();
        ctx.fillStyle = "#e85d75";
        for (let k = 0; k < 3; k++) {
            circ(x - 8 + hash(i + k) * 16, y - 22 + hash(i * 3 + k) * 14, 1.8);
            ctx.fill();
        }
    });
    // taş çarşı kemerleri
    every(off, 0.75, 760, (x, i) => {
        if (hash(i * 7) < 0.35)
            return;
        const w = 300, top = groundY - 150;
        ctx.fillStyle = P.stone;
        ctx.fillRect(x, top, w, 150);
        ctx.strokeStyle = "rgba(0,0,0,0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let y = top + 15; y < groundY; y += 15) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + w, y);
        }
        ctx.stroke();
        for (let k = 0; k < 3; k++) {
            const ax = x + 20 + k * 95;
            ctx.beginPath();
            ctx.moveTo(ax, groundY);
            ctx.lineTo(ax, top + 70);
            ctx.quadraticCurveTo(ax + 35, top + 10, ax + 70, top + 70);
            ctx.lineTo(ax + 70, groundY);
            ctx.closePath();
            ctx.fillStyle = g.sky === 2 ? "#ffd678" : "#5a3a22";
            ctx.fill();
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, top, w, 150);
        ctx.fillStyle = P.stoneD;
        ctx.fillRect(x - 6, top - 8, w + 12, 10);
    });
    ctx.fillStyle = P.ground;
    ctx.fillRect(-viewW, groundY, viewW * 3, viewH + 200);
    ctx.fillStyle = P.groundD;
    const so = off % 44;
    for (let r = 0; r < 3; r++)
        for (let x = -so - 44 + (r % 2) * 22; x < viewW + 44; x += 44) {
            rrect(x + 2, groundY + 4 + r * 13, 40, 10, 3);
            ctx.fill();
        }
}
function drawCheckpoint6(st) {
    const x0 = st.x, x1 = st.x + st.len;
    if (x1 < -200 || x0 > viewW + 200)
        return;
    const P = GSKY[g.sky], durak = GUNEYDOGU[st.idx];
    for (const hx of [x0 + 140, x0 + 930]) {
        if (hx > viewW + 300 || hx + 420 < -200)
            continue;
        const top = groundY - 180;
        // kesme taş han: kemerli kapı, cumba, afişler
        ctx.fillStyle = P.stone;
        ctx.fillRect(hx, top, 420, 180);
        ctx.strokeStyle = "rgba(0,0,0,0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let y = top + 14; y < groundY; y += 14) {
            ctx.moveTo(hx, y);
            ctx.lineTo(hx + 420, y);
        }
        for (let r = 0; r < 13; r++)
            for (let x = hx + (r % 2) * 18; x < hx + 420; x += 36) {
                ctx.moveTo(x, top + r * 14);
                ctx.lineTo(x, top + r * 14 + 14);
            }
        ctx.stroke();
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3;
        ctx.strokeRect(hx, top, 420, 180);
        ctx.fillStyle = P.stoneD;
        ctx.fillRect(hx - 8, top - 10, 436, 12);
        ctx.beginPath();
        ctx.moveTo(hx + 170, groundY);
        ctx.lineTo(hx + 170, top + 80);
        ctx.quadraticCurveTo(hx + 210, top + 20, hx + 250, top + 80);
        ctx.lineTo(hx + 250, groundY);
        ctx.closePath();
        fillOut("#6b3e1f", 2.5);
        ctx.fillStyle = "#d9a441";
        circ(hx + 236, groundY - 50, 3);
        ctx.fill();
        rrect(hx + 150, top + 8, 120, 24, 4);
        fillOut("#7a1f1f", 2);
        ctx.fillStyle = "#ffe08a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitText(durak.ad.toLocaleUpperCase("tr"), 110, 12, "900");
        ctx.fillText(durak.ad.toLocaleUpperCase("tr"), hx + 210, top + 21);
        drawPoster(hx + 30, top + 50, 80, 104, st.idx * 3 + (hx > x0 + 500 ? 1 : 0));
        drawPoster(hx + 310, top + 50, 80, 104, st.idx * 3 + (hx > x0 + 500 ? 2 : 4));
    }
    // bakırcı tezgâhı: örs, kazanlar, usta
    for (const cx of [x0 + 680, x0 + 1460]) {
        if (cx < -100 || cx > viewW + 100)
            continue;
        for (const [dx, s] of [[-40, 1], [-14, 0.8], [8, 1.1]]) {
            ctx.beginPath();
            ctx.moveTo(cx + dx - 14 * s, groundY);
            ctx.quadraticCurveTo(cx + dx - 18 * s, groundY - 22 * s, cx + dx, groundY - 24 * s);
            ctx.quadraticCurveTo(cx + dx + 18 * s, groundY - 22 * s, cx + dx + 14 * s, groundY);
            ctx.closePath();
            fillOut("#d9823b", 2);
            ctx.fillStyle = "rgba(255,255,255,0.35)";
            ell(cx + dx - 5 * s, groundY - 14 * s, 3, 6 * s);
            ctx.fill();
        }
        rrect(cx + 30, groundY - 26, 26, 10, 3);
        fillOut("#4a4a56", 2);
        ctx.fillStyle = "#3a3a44";
        ctx.fillRect(cx + 38, groundY - 16, 10, 16);
        drawAmca(cx + 76, groundY - 2, st.idx, true);
        const hm = Math.abs(Math.sin(g.time * 8));
        limbO([[cx + 66, groundY - 42], [cx + 54, groundY - 34 - hm * 14]], 3, "#6b4a2a");
        if (hm > 0.95 && Math.random() < 0.3)
            burst(cx + 46, groundY - 26, 3, { colors: ["#ffe15a", "#ffb347"], speed: 90, up: 1, kind: 2, life: 0.25, grav: 400 });
    }
    let k = 0;
    for (let x = x0 + 330; x < x1 - 80; x += 380, k++) {
        if (x < -30 || x > viewW + 30)
            continue;
        drawFolk(x, groundY - 2, st.idx * 5 + k, false, k % 2 === 0, k % 2 ? "turist" : "cayci");
    }
}
function drawCamel(cx, base) {
    const s = Math.sin(g.time * 7);
    ctx.save();
    ctx.translate(cx, base);
    ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ell(0, 0, 26, 3);
    ctx.fill();
    for (const [lx, ph] of [[-16, 1], [-8, -1], [10, -1], [18, 1]])
        limbO([[lx, -30], [lx + s * 5 * ph, -2]], 4.5, "#c8955a");
    ctx.beginPath();
    ctx.moveTo(-24, -30);
    ctx.quadraticCurveTo(-22, -52, -10, -50);
    ctx.quadraticCurveTo(-2, -64, 8, -50);
    ctx.quadraticCurveTo(22, -52, 24, -34);
    ctx.quadraticCurveTo(0, -24, -24, -30);
    fillOut("#d9a86a", 2.2);
    limbO([[20, -38], [30, -56], [34, -64]], 7, "#d9a86a");
    ell(38, -64, 9, 6, 0.2);
    fillOut("#d9a86a", 2);
    ctx.fillStyle = OUT;
    circ(40, -67, 1.4);
    ctx.fill();
    rrect(-12, -58, 18, 8, 2);
    fillOut("#c0392b", 1.6); // eğer örtüsü
    ctx.restore();
}
function drawGuneydoguObstacle(o) {
    const x = o.x, base = groundY;
    switch (o.kind) {
        case 0: { // isot çuvalı
            ctx.beginPath();
            ctx.moveTo(x + 2, base);
            ctx.quadraticCurveTo(x - 3, base - 18, x + 4, base - 26);
            ctx.lineTo(x + 32, base - 26);
            ctx.quadraticCurveTo(x + 39, base - 18, x + 34, base);
            ctx.closePath();
            fillOut("#efe6d0", 2.2);
            ctx.fillStyle = "#8a1f12";
            ell(x + 18, base - 27, 13, 5);
            ctx.fill();
            ctx.fillStyle = "#c0392b";
            ell(x + 16, base - 29, 8, 3);
            ctx.fill();
            ctx.fillStyle = "#8a1f12";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("İSOT", 26, 10, "900");
            ctx.fillText("İSOT", x + 18, base - 11);
            return true;
        }
        case 1: { // üst üste bakır kazanlar
            for (const [dy, w] of [[0, 30], [16, 26], [30, 20]]) {
                const y = base - dy;
                ctx.beginPath();
                ctx.moveTo(x + 12 - w / 2, y);
                ctx.quadraticCurveTo(x + 12 - w / 2 - 3, y - 16, x + 12, y - 17);
                ctx.quadraticCurveTo(x + 12 + w / 2 + 3, y - 16, x + 12 + w / 2, y);
                ctx.closePath();
                fillOut("#d9823b", 2);
                ctx.fillStyle = "rgba(255,255,255,0.35)";
                ell(x + 8, y - 9, 2.5, 5);
                ctx.fill();
            }
            return true;
        }
        case 2: { // tabure üstünde sini ve çay bardakları
            ctx.fillStyle = "#6b4a2a";
            ctx.fillRect(x + 4, base - 22, 4, 22);
            ctx.fillRect(x + 22, base - 22, 4, 22);
            rrect(x + 2, base - 26, 26, 5, 2);
            fillOut("#8a5a32", 1.8);
            ell(x + 15, base - 28, 19, 4);
            fillOut("#d9a441", 2);
            for (const bx of [x + 6, x + 15, x + 24]) {
                rrect(bx - 3, base - 40, 6, 10, 2);
                fillOut("rgba(255,255,255,0.9)", 1.1);
                ctx.fillStyle = "#b5422a";
                ctx.fillRect(bx - 2, base - 37, 4, 6);
            }
            return true;
        }
        case 3: { // kilim ruloları
            for (const dx of [0, 38]) {
                rrect(x + dx, base - 26, 34, 26, 12);
                fillOut(["#c0392b", "#7a1f1f"][dx ? 1 : 0], 2.2);
                ctx.strokeStyle = "#ffd23a";
                ctx.lineWidth = 2;
                ctx.beginPath();
                for (let k = 6; k < 34; k += 9) {
                    ctx.moveTo(x + dx + k, base - 24);
                    ctx.lineTo(x + dx + k, base - 2);
                }
                ctx.stroke();
                ctx.fillStyle = "#3a1a10";
                ell(x + dx + 34, base - 13, 4, 12);
                ctx.fill();
            }
            return true;
        }
        case 4:
            drawHanging(o, 4, (i, hx, hy) => {
                ctx.strokeStyle = OUT;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(hx, hy);
                ctx.lineTo(hx, hy + 6);
                ctx.stroke();
                const r = 9 + (i % 2) * 3;
                ctx.beginPath();
                ctx.moveTo(hx - r, hy + 8);
                ctx.lineTo(hx + r, hy + 8);
                ctx.quadraticCurveTo(hx + r + 2, hy + 8 + r * 2, hx, hy + 10 + r * 2);
                ctx.quadraticCurveTo(hx - r - 2, hy + 8 + r * 2, hx - r, hy + 8);
                fillOut("#d9823b", 2);
                ctx.fillStyle = "rgba(255,255,255,0.35)";
                ell(hx - 3, hy + 14, 2, 4);
                ctx.fill();
            });
            return true;
        case 5:
            drawFlock(o, false);
            return true;
        case 7: { // ipe asılı kilim
            const bottom = base - o.h, ry = bottom - 70;
            ctx.fillStyle = "#6b4a2a";
            ctx.fillRect(x - 30, ry - 160, 5, 160);
            ctx.fillRect(x + o.w + 25, ry - 160, 5, 160);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x - 28, ry);
            ctx.lineTo(x + o.w + 28, ry);
            ctx.stroke();
            const sw = Math.sin(g.time * 2 + o.seed) * 2;
            ctx.beginPath();
            ctx.moveTo(x, ry);
            ctx.lineTo(x + o.w, ry);
            ctx.lineTo(x + o.w + sw, bottom);
            ctx.lineTo(x + sw, bottom);
            ctx.closePath();
            fillOut("#a8322a", 2.2);
            ctx.save();
            ctx.clip();
            ctx.strokeStyle = "#ffd23a";
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 5, ry + 5, o.w - 10, 60);
            ctx.fillStyle = "#1d3f80";
            for (let k = 0; k < 3; k++) {
                const dx = x + 12 + k * 16, dy = ry + 34;
                ctx.beginPath();
                ctx.moveTo(dx, dy - 10);
                ctx.lineTo(dx + 7, dy);
                ctx.lineTo(dx, dy + 10);
                ctx.lineTo(dx - 7, dy);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
            ctx.strokeStyle = "#f4e3b0";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let k = 3; k < o.w; k += 5) {
                ctx.moveTo(x + k + sw, bottom);
                ctx.lineTo(x + k + sw, bottom + 5);
            }
            ctx.stroke();
            return true;
        }
        case 6:
            if (o.w > 30)
                drawCamel(x + o.w / 2, base);
            else
                drawFolk(x + o.w / 2, base, o.seed, true, true, "cayci");
            return true;
        case 10:
            drawThrown(o, 5);
            return true;
    }
    return false;
}
/** Fıstık çuvalı yüklü yeşil traktör + römork */
function drawTractor(tr) {
    const top = groundY - TRAIN_ROOF, bot = groundY;
    for (let c = 0; c < tr.cars; c++) {
        const x0 = tr.x + c * (CAR_LEN + 10);
        if (x0 > viewW + 40 || x0 + CAR_LEN < -40)
            continue;
        if (c === 0) {
            // traktör (sola bakar): büyük arka teker, kabin, egzoz
            circ(x0 + 30, bot - 16, 16);
            fillOut("#2b2b33", 2.5);
            circ(x0 + 30, bot - 16, 7);
            fillOut("#ffd23a", 1.5);
            rrect(x0 + 4, top + 50, 120, 30, 6);
            fillOut("#2e9e5b", 3);
            rrect(x0 + 70, top + 2, 54, 52, 4);
            fillOut("#2e9e5b", 3);
            rrect(x0 + 76, top + 8, 40, 26, 3);
            fillOut("#cfe8f6", 2);
            ctx.fillStyle = "#3a3a44";
            ctx.fillRect(x0 + 46, top + 18, 7, 34);
            const p = (g.time * 2) % 1;
            ctx.fillStyle = `rgba(80,80,80,${0.5 * (1 - p)})`;
            circ(x0 + 49, top + 12 - p * 30, 5 + p * 8);
            ctx.fill();
            circ(x0 + 98, bot - 26, 26);
            fillOut("#2b2b33", 3);
            circ(x0 + 98, bot - 26, 11);
            fillOut("#ffd23a", 2);
            // kabin üstü = çatı
            rrect(x0 + 64, top - 2, 66, 8, 3);
            fillOut("#24824a", 2);
            // römork bağlantısı
            ctx.fillStyle = OUT;
            ctx.fillRect(x0 + 124, bot - 34, 40, 5);
            const bx = x0 + 164;
            rrect(bx, top + 40, x0 + CAR_LEN - 4 - bx, 34, 3);
            fillOut("#c0392b", 2.5);
            for (let r = 0; r < 2; r++)
                for (let x = bx + 2 + (r % 2) * 14; x < x0 + CAR_LEN - 30; x += 30) {
                    const y = top + 22 - r * 20;
                    ctx.beginPath();
                    ctx.moveTo(x, y + 20);
                    ctx.quadraticCurveTo(x - 2, y + 4, x + 4, y + 1);
                    ctx.lineTo(x + 24, y + 1);
                    ctx.quadraticCurveTo(x + 30, y + 4, x + 28, y + 20);
                    ctx.closePath();
                    fillOut("#efe6d0", 2);
                    ctx.fillStyle = "#7cb342";
                    ctx.fillRect(x + 8, y + 8, 12, 3);
                }
            for (const wx of [bx + 30, x0 + CAR_LEN - 30]) {
                circ(wx, bot - 12, 12);
                fillOut("#2b2b33", 2.2);
            }
        }
        else {
            rrect(x0 + 6, top + 40, CAR_LEN - 12, 34, 3);
            fillOut("#c0392b", 2.5);
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("ANTEP FISTIĞI", 140, 13, "900");
            ctx.fillText("ANTEP FISTIĞI", x0 + CAR_LEN / 2, top + 58);
            for (let r = 0; r < 2; r++)
                for (let x = x0 + 8 + (r % 2) * 14; x < x0 + CAR_LEN - 30; x += 30) {
                    const y = top + 22 - r * 20;
                    ctx.beginPath();
                    ctx.moveTo(x, y + 20);
                    ctx.quadraticCurveTo(x - 2, y + 4, x + 4, y + 1);
                    ctx.lineTo(x + 24, y + 1);
                    ctx.quadraticCurveTo(x + 30, y + 4, x + 28, y + 20);
                    ctx.closePath();
                    fillOut("#efe6d0", 2);
                    ctx.fillStyle = "#7cb342";
                    ctx.fillRect(x + 8, y + 8, 12, 3);
                }
            ctx.fillStyle = OUT;
            ctx.fillRect(x0 - 12, bot - 34, 18, 5);
            for (const wx of [x0 + 50, x0 + CAR_LEN - 50]) {
                circ(wx, bot - 12, 12);
                fillOut("#2b2b33", 2.2);
            }
        }
    }
    if (Math.random() < 0.5)
        burst(tr.x + tr.len, groundY - 6, 1, { colors: ["rgba(200,170,120,0.6)"], speed: 60, up: 1, kind: 0, life: 0.5, grav: 100, vx: 60 });
}
/** Lahmacun Efendi: fırıl fırıl dönen, uçan dev lahmacun; limon dilimi şapkalı */
function drawLahmacun(cx, footY, t, danger, mode = 0) {
    const R = 86, tilt = 0.34;
    const bob = Math.sin(t * 5) * 8;
    const cy = footY - 120 + bob;
    const spin = mode === 2 ? t * 2 : t * 14;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ell(cx + 4, footY + 1, 60 - bob * 0.5, 6);
    ctx.fill();
    // dönme çizgileri
    if (mode !== 2) {
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.ellipse(cx, cy + 24 + k * 10, R * (0.7 - k * 0.15), 6, 0, 0.2, Math.PI - 0.2);
            ctx.stroke();
        }
    }
    const arm = Math.sin(t * 10);
    if (mode === 1) {
        limbO([[cx - R + 10, cy + 4], [cx - R - 26, cy - 24]], 8, "#d9a85a");
        drawMini(5, cx - R - 30, cy - 32, 0);
    }
    else if (mode === 2) {
        limbO([[cx - 40, cy], [cx - 34, cy - 100]], 8, "#d9a85a");
        circ(cx - 34, cy - 100, 8);
        fillOut("#e8c27a", 2);
    }
    else
        limbO([[cx - R + 10, cy + 4], [cx - R - 20, cy + 20 + arm * 12]], 8, "#d9a85a");
    // kalınlık (alt kenar)
    ell(cx, cy + 9, R, R * tilt);
    fillOut("#c98a3a", 3);
    // üst yüz: hamur kenarı + kıymalı harç
    ell(cx, cy, R, R * tilt);
    fillOut("#e8c27a", 3);
    ell(cx, cy, R - 10, R * tilt - 5);
    ctx.fillStyle = "#b5422a";
    ctx.fill();
    ctx.save();
    ell(cx, cy, R - 10, R * tilt - 5);
    ctx.clip();
    for (let i = 0; i < 40; i++) {
        const a = spin + hash(i) * Math.PI * 2, d = hash(i + 40) * (R - 14);
        const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * tilt;
        ctx.fillStyle = i % 4 === 0 ? "#3c9a3c" : i % 4 === 1 ? "#e8433a" : "#7a2a14";
        ell(px, py, i % 4 === 0 ? 4 : 3, i % 4 === 0 ? 1.6 : 1.4);
        ctx.fill();
    }
    ctx.restore();
    // yüz: harcın üstünde
    const ey = cy - 4, focus = 2 + danger * 2;
    parisEyes = [cx - 10, cx + 22, ey];
    if (mode === 2) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3.5;
        for (const ex of [cx - 10, cx + 22]) {
            ctx.beginPath();
            ctx.arc(ex, ey + 4, 8, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
        }
    }
    else
        for (const ex of [cx - 10, cx + 22]) {
            ell(ex, ey - 6, 10, 12);
            fillOut("#fff", 2.2);
            ctx.fillStyle = OUT;
            circ(ex + focus, ey - 5, 5);
            ctx.fill();
            ctx.fillStyle = "#fff";
            circ(ex + focus + 2, ey - 8, 1.6);
            ctx.fill();
        }
    if (mode !== 2) {
        limbO([[cx - 22, ey - 22], [cx - 2, ey - 18]], 4.5, "#3a1a08");
        limbO([[cx + 10, ey - 18], [cx + 34, ey - 23]], 4.5, "#3a1a08");
    }
    const open = mode === 2 ? 8 : 3 + danger * 6;
    ell(cx + 8, cy + 14, 13, open);
    fillOut("#5a1a1a", 2);
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 6);
    ctx.quadraticCurveTo(cx - 4, cy, cx + 8, cy + 5);
    ctx.quadraticCurveTo(cx + 20, cy, cx + 34, cy + 6);
    ctx.quadraticCurveTo(cx + 20, cy + 10, cx + 8, cy + 9);
    ctx.quadraticCurveTo(cx - 4, cy + 10, cx - 18, cy + 6);
    fillOut("#1c1c24", 1.4);
    // limon dilimi şapka
    ctx.save();
    ctx.translate(cx + 30, cy - 26);
    ctx.rotate(-0.25);
    ctx.beginPath();
    ctx.arc(0, 0, 20, Math.PI, 0);
    ctx.closePath();
    fillOut("#ffe15a", 2.2);
    ctx.beginPath();
    ctx.arc(0, 0, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = "#fff6a8";
    ctx.fill();
    ctx.strokeStyle = "#e8c43a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 1; k < 6; k++) {
        const a = Math.PI + k * Math.PI / 6;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
    }
    ctx.stroke();
    ctx.restore();
    if (mode === 2) {
        limbO([[cx + 40, cy], [cx + 36, cy - 100]], 8, "#d9a85a");
        circ(cx + 36, cy - 100, 8);
        fillOut("#e8c27a", 2);
    }
    else
        limbO([[cx + R - 10, cy + 4], [cx + R + 22, cy - 10 - arm * 12 - danger * 8]], 8, "#d9a85a");
    if (mode === 1)
        speech(cx + 96, cy - 50, "Al fıstık!");
    if (mode !== 2)
        nameTag(cx, cy + 50, "Lahmacun Efendi");
}
/** Göbeklitepe: T biçimli dikilitaşlar, kabartmalar, tabela */
function drawTPillar(px, base, h) {
    rrect(px - 16, base - h, 32, h, 3);
    fillOut("#d8c8a8", 2.5);
    rrect(px - 34, base - h - 26, 68, 28, 4);
    fillOut("#e3d4b4", 2.5);
    ctx.strokeStyle = "rgba(80,60,40,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - 8, base - h * 0.6);
    ctx.quadraticCurveTo(px, base - h * 0.7, px + 8, base - h * 0.6);
    ctx.lineTo(px + 10, base - h * 0.45);
    ctx.moveTo(px - 8, base - h * 0.6);
    ctx.lineTo(px - 10, base - h * 0.45);
    ctx.stroke(); // tilki kabartması
    ctx.beginPath();
    ctx.moveTo(px - 10, base - h * 0.3);
    ctx.lineTo(px + 10, base - h * 0.3);
    ctx.moveTo(px - 10, base - h * 0.25);
    ctx.lineTo(px + 10, base - h * 0.25);
    ctx.stroke(); // kemer kolları
}
function drawGobekli(x) {
    if (x > viewW + 400)
        return;
    const base = groundY;
    ctx.fillStyle = "#b9a27a";
    ctx.beginPath();
    ctx.ellipse(x + 210, base + 4, 220, 18, 0, Math.PI, 0);
    ctx.fill();
    for (let k = 0; k < 9; k++) {
        ctx.fillStyle = "#a8906a";
        rrect(x + 20 + k * 44, base - 18 - (k % 2) * 4, 38, 20, 6);
        ctx.fill();
    }
    drawTPillar(x + 120, base, 130);
    drawTPillar(x + 330, base, 120);
    if (!(g.win >= 0 && g.slip >= 0.8))
        drawTPillar(x + 230, base, 160);
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(x + 21, base - 84, 7, 84);
    rrect(x - 30, base - 120, 110, 36, 5);
    fillOut("#6b3e1f", 2.2);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText("GÖBEKLİTEPE", 98, 13, "900");
    ctx.fillText("GÖBEKLİTEPE", x + 25, base - 102);
}
/** 6. bölüm sonu: Lahmacun Efendi dikilitaşa çarpar ve sarılıp dürüm olur */
function drawLahmacunEnd(pcx) {
    const s = g.slip, px = endX() + 230;
    if (s < 0.8) {
        const k = s / 0.8;
        const x = pcx + (px - pcx) * k, fy = groundY - Math.sin(Math.PI * k) * 120 + 30 * k;
        drawLahmacun(x, fy, g.time * 2, 0.6, 0);
        if (s < 0.6)
            speech(Math.min(viewW - 100, x + 90), groundY - 260, "Kaçamazsııın!");
        return;
    }
    // dürüm: dikilitaşın üst kısmına sarılmış rulo
    const base = groundY, h = 160;
    rrect(px - 16, base - h, 32, h, 3);
    fillOut("#d8c8a8", 2.5);
    rrect(px - 34, base - h - 26, 68, 28, 4);
    fillOut("#e3d4b4", 2.5);
    const top = base - h - 40, bot = base - 70;
    rrect(px - 38, top, 76, bot - top, 30);
    fillOut("#e8c27a", 3);
    ctx.strokeStyle = "#c98a3a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let y = top + 22; y < bot - 10; y += 22) {
        ctx.moveTo(px - 36, y);
        ctx.quadraticCurveTo(px, y + 12, px + 36, y - 6);
    }
    ctx.stroke();
    ctx.fillStyle = "#3c9a3c";
    for (let k = 0; k < 4; k++) {
        ell(px - 30 + k * 18, top + 4, 6, 3, k);
        ctx.fill();
    }
    // sersem yüz + limon şapka yerde
    for (const ex of [px - 12, px + 14]) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ex - 5, top + 40);
        ctx.lineTo(ex + 5, top + 48);
        ctx.moveTo(ex + 5, top + 40);
        ctx.lineTo(ex - 5, top + 48);
        ctx.stroke();
    }
    ell(px + 1, top + 62, 8, 5);
    fillOut("#5a1a1a", 1.8);
    ctx.save();
    ctx.translate(px + 70, base - 6);
    ctx.beginPath();
    ctx.arc(0, 0, 14, Math.PI, 0);
    ctx.closePath();
    fillOut("#ffe15a", 2);
    ctx.restore();
    drawDizzy(px, top - 16);
    if (s > 1.0 && s < 3.2)
        speech(Math.min(viewW - 100, px + 80), top - 30, "Dürüm oldum!");
}
/** Serap: sıcak hava dalgası, ufukta sahte göl, sarı-turuncu pus */
function drawMirage() {
    const L = darkLevel();
    if (L <= 0)
        return;
    const fx = runnerX + 70, fy = groundY - g.runY - 40;
    const gr = ctx.createRadialGradient(fx, fy, 50, fx, fy, 270);
    gr.addColorStop(0, `rgba(255, 220, 150, ${L * 0.05})`);
    gr.addColorStop(0.5, `rgba(255, 200, 120, ${L * 0.6})`);
    gr.addColorStop(1, `rgba(250, 180, 100, ${L * 0.95})`);
    ctx.fillStyle = gr;
    ctx.fillRect(-50, -50, viewW + 100, viewH + 100);
    // titreyen hava çizgileri
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * L})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
        const y = 40 + i * 24;
        ctx.moveTo(-10, y);
        for (let x = 0; x <= viewW + 20; x += 20)
            ctx.lineTo(x, y + Math.sin(x * 0.04 + g.time * 8 + i) * 4);
    }
    ctx.stroke();
    // ufukta parlayan sahte göl
    ctx.fillStyle = `rgba(160, 210, 255, ${0.5 * L})`;
    ell(viewW * 0.75, groundY - 6, 160, 7 + Math.sin(g.time * 6) * 2);
    ctx.fill();
}
// =====================================================================
// ---------- 7. bölüm (final): Ankara, eve dönüş ----------
// =====================================================================
const ASKY = [
    { top: "#6aa8dc", bot: "#dcecf6", cloud: "rgba(255,255,255,0.8)", far: "#9aa6ba", apt: "#e8dcc8", aptD: "#cbbfa8", win: "#7fa9c8", tree: "#4f8f4c", road: "#55575f", side: "#b8b2a6" },
    { top: "#43407e", bot: "#f6a06c", cloud: "rgba(255,190,160,0.65)", far: "#6e5e82", apt: "#e0c0a8", aptD: "#c4a08c", win: "#ffd678", tree: "#3f6f3c", road: "#4e4c56", side: "#b09c90" },
    { top: "#0a1028", bot: "#24305a", cloud: "rgba(120,140,180,0.25)", far: "#22283e", apt: "#3e4256", aptD: "#30344a", win: "#ffd678", tree: "#1f3326", road: "#2e2f36", side: "#4a4a52" },
];
function drawAnkaraSky() {
    const P = ASKY[g.sky];
    drawSimpleSky(P);
    const off = g.bgOff;
    // kale tepesi + uzak bloklar
    every(off, 0.02, 1600, (x) => {
        ctx.fillStyle = P.far;
        ctx.beginPath();
        ctx.moveTo(x - 200, groundY - 60);
        ctx.quadraticCurveTo(x, groundY - 170, x + 200, groundY - 60);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x - 50, groundY - 160, 100, 24);
        for (let k = -50; k < 50; k += 12)
            ctx.fillRect(x + k, groundY - 168, 7, 8);
        ctx.fillRect(x - 70, groundY - 175, 16, 40);
        ctx.fillRect(x + 54, groundY - 172, 16, 36);
    });
    ctx.fillStyle = P.far;
    every(off, 0.04, 70, (x, i) => { const h = 40 + hash(i) * 60; ctx.fillRect(x, groundY - 60 - h, 54, h + 60); });
    // Atakule
    every(off, 0.05, 2100, (x) => {
        ctx.fillStyle = g.sky === 2 ? "#3a3f5c" : "#8a94a8";
        ctx.fillRect(x - 6, groundY - 230, 12, 230);
        ell(x, groundY - 238, 26, 16);
        fillOut(g.sky === 2 ? "#3a3f5c" : "#a8b0c0", 1.5);
        ctx.fillStyle = g.sky === 2 ? "#ffd678" : "#5a6a88";
        ctx.fillRect(x - 24, groundY - 240, 48, 4);
        ctx.fillStyle = g.sky === 2 ? "#3a3f5c" : "#8a94a8";
        ctx.fillRect(x - 1.5, groundY - 272, 3, 20);
    });
}
function drawAnkaraWorld(off) {
    const P = ASKY[g.sky];
    // apartman sırası
    every(off, 0.5, 200, (x, i) => {
        const h = 130 + hash(i) * 70, w = 170;
        ctx.fillStyle = hash(i + 3) < 0.5 ? P.apt : P.aptD;
        ctx.fillRect(x, groundY - h, w, h);
        ctx.strokeStyle = "rgba(0,0,0,0.25)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, groundY - h, w, h);
        for (let fy = groundY - h + 14; fy < groundY - 30; fy += 34)
            for (let fx = x + 14; fx < x + w - 20; fx += 38) {
                ctx.fillStyle = g.sky === 2 ? (hash(fx * 0.1 + fy) < 0.55 ? P.win : "#1c2030") : P.win;
                ctx.fillRect(fx, fy, 22, 18);
                ctx.fillStyle = "rgba(0,0,0,0.2)";
                ctx.fillRect(fx - 3, fy + 18, 28, 4); // balkon
            }
    });
    // kavaklar, sokak lambaları
    every(off, 0.9, 260, (x, i) => {
        if (i % 3 === 2) {
            ctx.fillStyle = "#3a3f4b";
            ctx.fillRect(x - 2, groundY - 140, 4, 140);
            ctx.fillStyle = g.sky === 2 ? "#ffe08a" : "#e6e6e6";
            rrect(x - 8, groundY - 148, 22, 8, 3);
            ctx.fill();
            if (g.sky === 2) {
                ctx.fillStyle = "rgba(255,224,138,0.15)";
                circ(x + 3, groundY - 120, 50);
                ctx.fill();
            }
        }
        else {
            ctx.fillStyle = "#6b4a2a";
            ctx.fillRect(x - 3, groundY - 60, 6, 60);
            ctx.fillStyle = P.tree;
            ell(x, groundY - 110, 18, 60);
            ctx.fill();
        }
    });
    // kaldırım + asfalt
    ctx.fillStyle = P.side;
    ctx.fillRect(-viewW, groundY - 8, viewW * 3, 10);
    ctx.fillStyle = "#8a8478";
    ctx.fillRect(-viewW, groundY, viewW * 3, 4);
    ctx.fillStyle = P.road;
    ctx.fillRect(-viewW, groundY + 4, viewW * 3, viewH + 200);
    ctx.fillStyle = "#e6e6e6";
    const lo = off % 80;
    for (let x = -lo - 80; x < viewW + 80; x += 80)
        ctx.fillRect(x, groundY + 22, 40, 4);
}
function drawCheckpoint7(st) {
    const x0 = st.x, x1 = st.x + st.len;
    if (x1 < -200 || x0 > viewW + 200)
        return;
    const durak = ANKARA[st.idx];
    // otobüs durağı + büfe
    for (const hx of [x0 + 150, x0 + 950]) {
        if (hx > viewW + 300 || hx + 420 < -200)
            continue;
        const top = groundY - 150;
        // durak sığınağı
        ctx.fillStyle = "#3a3f4b";
        ctx.fillRect(hx, top + 10, 6, 140);
        ctx.fillRect(hx + 214, top + 10, 6, 140);
        rrect(hx - 8, top, 236, 14, 3);
        fillOut("#1d6fb8", 2.5);
        ctx.fillStyle = "rgba(200,230,255,0.35)";
        ctx.fillRect(hx + 6, top + 14, 208, 110);
        drawPoster(hx + 20, top + 22, 80, 100, st.idx * 3 + (hx > x0 + 500 ? 1 : 0));
        drawPoster(hx + 120, top + 22, 80, 100, st.idx * 3 + (hx > x0 + 500 ? 2 : 4));
        rrect(hx + 30, groundY - 26, 160, 8, 3);
        fillOut("#8a5a32", 2); // bank
        // durak tabelası
        ctx.fillStyle = "#3a3f4b";
        ctx.fillRect(hx + 250, top - 30, 5, 180);
        rrect(hx + 228, top - 60, 150, 40, 6);
        fillOut("#ffffff", 2.5);
        ctx.fillStyle = "#1d6fb8";
        ctx.fillRect(hx + 228, top - 60, 30, 40);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        font(18, "900");
        ctx.fillText("D", hx + 243, top - 40);
        ctx.fillStyle = "#1d3f80";
        fitText(durak.ad, 112, 15, "900");
        ctx.fillText(durak.ad, hx + 318, top - 46);
        fitText("DURAK", 112, 10, "800");
        ctx.fillText("DURAK", hx + 318, top - 30);
    }
    // büfe
    for (const bx of [x0 + 620, x0 + 1420]) {
        if (bx < -150 || bx > viewW + 150)
            continue;
        rrect(bx - 50, groundY - 110, 100, 110, 4);
        fillOut("#f4f4f4", 2.5);
        rrect(bx - 56, groundY - 122, 112, 18, 3);
        fillOut("#c0392b", 2);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        font(12, "900");
        ctx.fillText("BÜFE", bx, groundY - 112.5);
        ctx.fillStyle = g.sky === 2 ? "#ffd678" : "#cfe8f6";
        ctx.fillRect(bx - 40, groundY - 96, 80, 44);
        for (let k = 0; k < 4; k++) {
            ctx.fillStyle = ["#e8433a", "#2f8fe0", "#ffd23a", "#2e9e5b"][k];
            ctx.fillRect(bx - 36 + k * 19, groundY - 70, 14, 16);
        } // gazeteler
        ctx.fillStyle = "#fff";
        for (let k = 0; k < 3; k++) {
            rrect(bx - 30 + k * 12, groundY - 92, 8, 14, 2);
            fillOut("#ffffff", 1.2);
        } // ayranlar
    }
    let k = 0;
    for (let x = x0 + 330; x < x1 - 80; x += 380, k++) {
        if (x < -30 || x > viewW + 30)
            continue;
        drawFolk(x, groundY - 2, st.idx * 5 + k, false, k % 2 === 0, k % 2 ? "memur" : "simitci");
    }
}
function drawAnkaraObstacle(o) {
    const x = o.x, base = groundY;
    switch (o.kind) {
        case 0: { // Ankara kedisi: beyaz, bir gözü mavi bir gözü sarı, kıvrılmış
            ell(x + 18, base - 11, 17, 11);
            fillOut("#ffffff", 2.2);
            ctx.beginPath();
            ctx.moveTo(x + 34, base - 6);
            ctx.quadraticCurveTo(x + 44, base - 2, x + 38, base - 18);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 7;
            ctx.stroke();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 4;
            ctx.stroke();
            circ(x + 6, base - 20, 10);
            fillOut("#ffffff", 2.2);
            for (const dx of [-6, 4]) {
                ctx.beginPath();
                ctx.moveTo(x + 6 + dx, base - 27);
                ctx.lineTo(x + 8 + dx, base - 36);
                ctx.lineTo(x + 12 + dx, base - 26);
                ctx.closePath();
                fillOut("#ffffff", 1.6);
            }
            ctx.fillStyle = "#4aa3e0";
            circ(x + 2, base - 21, 2.2);
            ctx.fill();
            ctx.fillStyle = "#f2c14e";
            circ(x + 9, base - 21, 2.2);
            ctx.fill();
            ctx.fillStyle = "#f2a0a8";
            circ(x + 5.5, base - 17, 1.3);
            ctx.fill();
            if (Math.sin(g.time * 2 + o.seed) > 0.7) {
                ctx.fillStyle = OUT;
                font(10, "900");
                ctx.textAlign = "center";
                ctx.fillText("z", x + 20, base - 30);
            }
            return true;
        }
        case 1: { // trafik dubası
            ctx.beginPath();
            ctx.moveTo(x + 2, base - 4);
            ctx.lineTo(x + 9, base - 46);
            ctx.lineTo(x + 15, base - 46);
            ctx.lineTo(x + 22, base - 4);
            ctx.closePath();
            fillOut("#ff7a2a", 2.2);
            ctx.fillStyle = "#fff";
            ctx.fillRect(x + 6, base - 32, 12, 6);
            ctx.fillRect(x + 4, base - 18, 16, 6);
            rrect(x - 2, base - 6, 28, 6, 2);
            fillOut("#3a3a44", 1.8);
            return true;
        }
        case 2: { // gevrek arabası
            rrect(x - 2, base - 34, 34, 22, 3);
            fillOut("#c0392b", 2);
            rrect(x + 1, base - 31, 28, 12, 2);
            fillOut("rgba(220,240,255,0.85)", 1.2);
            for (let k = 0; k < 3; k++) {
                circ(x + 6 + k * 9, base - 25, 3.5);
                ctx.strokeStyle = "#c8782f";
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }
            circ(x + 6, base - 7, 7);
            fillOut("#2b2b33", 2);
            circ(x + 24, base - 7, 7);
            fillOut("#2b2b33", 2);
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("GEVREK", 28, 7, "900");
            ctx.fillText("GEVREK", x + 15, base - 15.5);
            return true;
        }
        case 3: { // yol kazısı: çukur ve şeritli bariyer
            ctx.fillStyle = "#2a2a30";
            ell(x + 36, base + 6, 34, 7);
            ctx.fill();
            ctx.fillStyle = "#7a5a3a";
            ell(x + 8, base - 3, 10, 5);
            ctx.fill();
            ell(x + 64, base - 3, 10, 5);
            ctx.fill();
            for (const px of [x + 2, x + 68]) {
                ctx.fillStyle = "#3a3a44";
                ctx.fillRect(px, base - 30, 4, 30);
            }
            rrect(x, base - 30, 72, 9, 2);
            fillOut("#ffffff", 2);
            ctx.save();
            ctx.beginPath();
            ctx.rect(x, base - 30, 72, 9);
            ctx.clip();
            ctx.fillStyle = "#e8433a";
            for (let k = -10; k < 80; k += 14) {
                ctx.beginPath();
                ctx.moveTo(x + k, base - 21);
                ctx.lineTo(x + k + 7, base - 30);
                ctx.lineTo(x + k + 14, base - 30);
                ctx.lineTo(x + k + 7, base - 21);
                ctx.fill();
            }
            ctx.restore();
            ctx.fillStyle = "#ffb02a";
            circ(x + 4, base - 34, 3.5);
            ctx.fill();
            circ(x + 70, base - 34, 3.5);
            ctx.fill();
            return true;
        }
        case 4:
            drawHanging(o, 6, (i, hx, hy) => {
                ctx.beginPath();
                ctx.moveTo(hx - 7, hy);
                ctx.lineTo(hx + 7, hy);
                ctx.lineTo(hx + 7, hy + 16);
                ctx.lineTo(hx - 7, hy + 16);
                ctx.closePath();
                fillOut("#e30a17", 1.2);
                ctx.fillStyle = "#fff";
                circ(hx - 1, hy + 8, 3.6);
                ctx.fill();
                ctx.fillStyle = "#e30a17";
                circ(hx, hy + 8, 2.9);
                ctx.fill();
                ctx.fillStyle = "#fff";
                star(hx + 3.6, hy + 8, 1.6, -Math.PI / 2);
            });
            return true;
        case 5:
            drawFlock(o, true);
            return true;
        case 7: { // pankart
            const bottom = groundY - o.h, top = bottom - 34;
            ctx.fillStyle = "#3a3f4b";
            ctx.fillRect(x - 24, top - 180, 5, 190);
            ctx.fillRect(x + o.w + 19, top - 180, 5, 190);
            const sw = Math.sin(g.time * 3 + o.seed) * 2;
            ctx.beginPath();
            ctx.moveTo(x - 20, top);
            ctx.lineTo(x + o.w + 20, top);
            ctx.lineTo(x + o.w + 18 + sw, bottom);
            ctx.lineTo(x - 18 + sw, bottom);
            ctx.closePath();
            fillOut("#ffffff", 2.2);
            ctx.fillStyle = "#c0392b";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("EVE HOŞ GELDİN!", o.w + 30, 12, "900");
            ctx.fillText("EVE HOŞ GELDİN!", x + o.w / 2 + sw / 2, top + 17);
            return true;
        }
        case 6:
            drawFolk(x + o.w / 2, base, o.seed, true, true, "memur");
            return true;
        case 10:
            drawThrown(o, o.seed % 6);
            return true;
    }
    return false;
}
/** Körüklü belediye otobüsü */
function drawBus(tr) {
    const top = groundY - TRAIN_ROOF, bot = groundY;
    for (let c = 0; c < tr.cars; c++) {
        const x0 = tr.x + c * (CAR_LEN + 10);
        if (x0 > viewW + 40 || x0 + CAR_LEN < -40)
            continue;
        rrect(x0 + 2, top, CAR_LEN - 4, bot - top - 14, 10);
        fillOut("#f4f4f4", 3);
        ctx.fillStyle = "#1d6fb8";
        ctx.fillRect(x0 + 4, top + 52, CAR_LEN - 8, 12);
        for (let w = 0; w < 6; w++) {
            rrect(x0 + (c === 0 ? 70 : 16) + w * 38, top + 10, 30, 34, 4);
            fillOut(g.sky === 2 ? "#ffd678" : "#2d4b6e", 2);
        }
        if (c === 0) {
            rrect(x0 + 8, top + 8, 52, 44, 6);
            fillOut("#2d4b6e", 2);
            ctx.strokeStyle = "rgba(255,255,255,0.35)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x0 + 16, top + 44);
            ctx.lineTo(x0 + 30, top + 16);
            ctx.stroke();
            rrect(x0 + 10, top - 2, 60, 12, 2);
            fillOut("#1c1c24", 1.5);
            ctx.fillStyle = "#ffb347";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            fitText("ULUS – EV", 56, 9, "900");
            ctx.fillText("ULUS – EV", x0 + 40, top + 4);
            circ(x0 + 8, top + 64, 5);
            fillOut("#fff7c2", 2);
        }
        else {
            // körük
            ctx.fillStyle = "#3a3a44";
            for (let k = 0; k < 4; k++)
                ctx.fillRect(x0 - 10 + k * 3, top + 6, 2, bot - top - 26);
        }
        for (const wx of [x0 + 60, x0 + CAR_LEN - 50]) {
            circ(wx, bot - 12, 12);
            fillOut("#2b2b33", 2.5);
            circ(wx, bot - 12, 5);
            fillOut("#9aa5b1", 1.5);
        }
    }
}
/** Final kovalayanları: Paris önde, arkasında ötekiler küçük ve kalabalık */
function drawCrowd(cx, footY, t, danger, mode = 0) {
    const back = [
        [30, -150, drawLahmacun], [-34, -100, drawTesti], [62, -88, drawHamsi], [100, -30, drawCemen], [96, 0, drawSimit],
    ];
    for (const [dx, dy, fn] of back) {
        ctx.save();
        ctx.translate(cx + dx, footY + dy);
        ctx.scale(0.55, 0.55);
        hideNames = true;
        fn(0, 0, t + dx * 0.01, danger, mode === 1 ? 0 : mode);
        hideNames = false;
        ctx.restore();
    }
    ctx.save();
    ctx.translate(cx, footY);
    ctx.scale(0.88, 0.88);
    hideNames = true;
    drawParis(0, 0, t, danger, mode);
    hideNames = false;
    ctx.restore();
}
/** Ev: apartman girişi, yeşil kapı, "Hoş geldin" paspası, üstte pencere */
function drawHome(x) {
    if (x > viewW + 400)
        return;
    const P = ASKY[g.sky], hx = x + 40, top = groundY - 240;
    ctx.fillStyle = P.apt;
    ctx.fillRect(hx, top, 320, 240);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.strokeRect(hx, top, 320, 240);
    // kapı
    const dx = hx + 80;
    rrect(dx - 8, groundY - 130, 96, 130, 4);
    fillOut("#d6c7a8", 2.5);
    const open = g.win >= 0 && g.win < 0.95;
    rrect(dx, groundY - 122, 80, 122, 3);
    fillOut(open ? "#1c1c24" : "#2e7d4f", 2.5);
    if (!open) {
        ctx.fillStyle = "#d9a441";
        circ(dx + 66, groundY - 60, 4);
        ctx.fill();
        ctx.strokeStyle = "#245f3c";
        ctx.lineWidth = 2;
        ctx.strokeRect(dx + 10, groundY - 110, 60, 40);
        ctx.strokeRect(dx + 10, groundY - 62, 60, 50);
    }
    rrect(dx - 4, groundY - 4, 88, 6, 2);
    fillOut("#8a5a32", 1.5);
    ctx.fillStyle = "#ffe08a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    font(6, "900");
    ctx.fillText("HOŞ GELDİN", dx + 40, groundY - 1);
    // kapı numarası + ışık
    rrect(dx + 28, groundY - 146, 24, 14, 2);
    fillOut("#1d6fb8", 1.5);
    ctx.fillStyle = "#fff";
    font(9, "900");
    ctx.fillText("7", dx + 40, groundY - 139);
    // pencere: koşucu el sallar
    const wx = hx + 200, wy = top + 40;
    rrect(wx, wy, 80, 64, 4);
    fillOut(g.sky === 2 ? "#ffd678" : "#cfe8f6", 2.5);
    if (g.win >= 1.6) {
        ctx.save();
        rrect(wx, wy, 80, 64, 4);
        ctx.clip();
        ctx.fillStyle = "#f3e6b8";
        ctx.fillRect(wx, wy, 80, 64);
        drawRunnerBody(wx + 40, wy + 92, 0, "air", 0);
        ctx.restore();
        rrect(wx, wy, 80, 64, 4);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(wx + 40, wy);
    ctx.lineTo(wx + 40, wy + 64);
    ctx.stroke();
    for (const wx2 of [hx + 30, hx + 200]) {
        rrect(wx2, top + 140 - (wx2 === hx + 200 ? 0 : 100), 60, 50, 3);
        fillOut(g.sky === 2 ? "#ffd678" : "#cfe8f6", 2);
    }
    ctx.fillStyle = "#8a8478";
    ctx.fillRect(hx - 10, top - 12, 340, 14);
}
/** 7. bölüm sonu: hepsi kapıya koşar ve çerçevede sıkışıp kalır */
function drawCrowdEnd(pcx) {
    const s = g.slip, dx = endX() + 120;
    if (s < 0.6) {
        const k = s / 0.6;
        drawCrowd(pcx + (dx - 40 - pcx) * k, groundY, g.time, 0.9, 0);
        return;
    }
    // kapı çerçevesinde sıkışmış yığın
    const cx = dx + 40, base = groundY;
    const parts = [
        [-30, 0, 0.62, -0.3, drawCemen], [34, 0, 0.6, 0.3, drawHamsi], [0, -40, 0.55, 0.1, drawTesti], [-20, -86, 0.5, -0.5, drawSimit], [24, -110, 0.5, 0.4, drawLahmacun],
    ];
    for (const [ox, oy, sc, rot, fn] of parts) {
        ctx.save();
        ctx.translate(cx + ox, base + oy);
        ctx.rotate(rot + Math.sin(g.time * 10 + ox) * 0.03);
        ctx.scale(sc, sc);
        hideNames = true;
        fn(0, 0, 0, 1, 2);
        hideNames = false;
        ctx.restore();
    }
    ctx.save();
    ctx.translate(cx, base);
    ctx.scale(0.75, 0.75);
    drawParis(0, 0, 0, 1, 2);
    ctx.restore();
    drawDizzy(cx, base - 200);
    if (s > 0.8 && s < 4.5)
        speech(Math.min(viewW - 100, cx + 110), base - 230, "Sıkıştııık!");
}
// ---------- 4–7. bölüm afiş simgeleri ----------
const ADS4 = [
    { title: "SİMİT + ÇAY", sub: "Sabahın en güzeli", bg: "#c0392b", fg: "#fff", icon: 17 },
    { title: "BALIK EKMEK", sub: "Eminönü'nde!", bg: "#e9f4ff", fg: "#1d3f80", icon: 12 },
    { title: "KUMPİR", sub: "Ortaköy usulü", bg: "#ffcf6e", fg: "#5a3410", icon: 18 },
    { title: "MİDYE DOLMA", sub: "Limonlu olsun", bg: "#2b2b33", fg: "#ffe08a", icon: 19 },
    { title: "VAPUR", sub: "Kadıköy 20 dk", bg: "#1d6fb8", fg: "#fff", icon: 20 },
    { title: "LOKUM", sub: "Bir tane daha?", bg: "#e85d75", fg: "#fff", icon: 21 },
];
const ADS5 = [
    { title: "TESTİ KEBABI", sub: "Çömleği kırmadan olmaz", bg: "#c0703a", fg: "#fff", icon: 22 },
    { title: "AVANOS ÇÖMLEĞİ", sub: "Kendin yap!", bg: "#f5e6c8", fg: "#5a3410", icon: 23 },
    { title: "BALON TURU", sub: "Gün doğumunda", bg: "#7cb8e0", fg: "#1d3f80", icon: 24 },
    { title: "PEKMEZ", sub: "Taze üzümden", bg: "#5a2a3a", fg: "#ffe08a", icon: 15 },
    { title: "ATV SAFARİ", sub: "Tozu dumana kat", bg: "#ff7a2a", fg: "#fff", icon: 25 },
    { title: "YERALTI ŞEHRİ", sub: "8 kat aşağı", bg: "#3a2e28", fg: "#ffd678", icon: 26 },
];
const ADS6 = [
    { title: "BAKLAVA", sub: "Fıstıklı, çıtır", bg: "#2e7d3e", fg: "#ffe08a", icon: 27 },
    { title: "LAHMACUN", sub: "Arkana bakma!", bg: "#c0392b", fg: "#fff", icon: 28 },
    { title: "KATMER", sub: "Sabah kahvaltısı", bg: "#ffe08a", fg: "#5a3410", icon: 29 },
    { title: "MENENGİÇ", sub: "Sütlü kahve", bg: "#6b3e1f", fg: "#fff", icon: 30 },
    { title: "İSOT", sub: "Acı mı? Azıcık!", bg: "#7a1f1f", fg: "#ffe08a", icon: 31 },
    { title: "ANTEP FISTIĞI", sub: "Yeşil altın", bg: "#e8d6a8", fg: "#2e7d3e", icon: 32 },
];
const ADS7 = [
    { title: "ANKARA TAVASI", sub: "Fırından yeni çıktı", bg: "#c0703a", fg: "#fff", icon: 13 },
    { title: "GEVREK", sub: "Ankara'da simit", bg: "#c0392b", fg: "#fff", icon: 17 },
    { title: "KUĞULU PARK", sub: "Kuğulara selam", bg: "#2e9e5b", fg: "#fff", icon: 33 },
    { title: "ATAKULE", sub: "Şehre yukarıdan bak", bg: "#1d6fb8", fg: "#fff", icon: 34 },
    { title: "ANKARA KEDİSİ", sub: "Bir gözü mavi", bg: "#f4f4f4", fg: "#1d3f80", icon: 35 },
    { title: "EVE DÖNÜŞ", sub: "Az kaldı!", bg: "#ffcf6e", fg: "#5a3410", icon: 36 },
];
function drawPosterIcon4(icon, cx, cy) {
    switch (icon) {
        case 17:
            circ(cx, cy, 13);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 10;
            ctx.stroke();
            ctx.strokeStyle = "#c8782f";
            ctx.lineWidth = 7;
            ctx.stroke();
            ctx.fillStyle = "#f6e7b8";
            for (let i = 0; i < 10; i++) {
                const a = i * 0.63;
                ctx.fillRect(cx + Math.cos(a) * 13 - 1, cy + Math.sin(a) * 13 - 0.6, 2, 1.2);
            }
            break;
        case 18:
            ell(cx, cy + 4, 18, 11);
            fillOut("#d9a85a", 2);
            ctx.fillStyle = "#ffe15a";
            ell(cx, cy, 13, 6);
            ctx.fill();
            for (let k = 0; k < 5; k++) {
                ctx.fillStyle = ["#e8433a", "#2e9e5b", "#ff7a2a", "#8e44ad", "#fff"][k];
                circ(cx - 9 + k * 4.5, cy - 2 + (k % 2) * 3, 2.4);
                ctx.fill();
            }
            break;
        case 19:
            ell(cx, cy, 18, 10, -0.3);
            fillOut("#2b2b33", 2);
            ctx.fillStyle = "#e8a33a";
            ell(cx + 2, cy - 2, 12, 5, -0.3);
            ctx.fill();
            ctx.fillStyle = "#ffe15a";
            ell(cx + 16, cy - 10, 5, 3);
            ctx.fill();
            break;
        case 20:
            ctx.beginPath();
            ctx.moveTo(cx - 22, cy + 2);
            ctx.lineTo(cx + 22, cy + 2);
            ctx.lineTo(cx + 18, cy + 12);
            ctx.lineTo(cx - 18, cy + 12);
            ctx.closePath();
            fillOut("#ffffff", 2);
            rrect(cx - 14, cy - 8, 28, 10, 2);
            fillOut("#ffffff", 1.8);
            rrect(cx - 3, cy - 18, 7, 10, 1);
            fillOut("#f2c14e", 1.5);
            break;
        case 21:
            for (let k = 0; k < 3; k++) {
                rrect(cx - 18 + k * 13, cy - 4 + (k % 2) * 4, 11, 11, 2);
                fillOut(["#ff8aa8", "#ffffff", "#ff8aa8"][k], 1.6);
            }
            break;
        case 22:
            ell(cx, cy + 4, 14, 13);
            fillOut("#c0703a", 2);
            rrect(cx - 6, cy - 14, 12, 8, 2);
            fillOut("#c0703a", 1.6);
            ctx.fillStyle = "#f4e3b0";
            ell(cx, cy - 14, 6, 2);
            ctx.fill();
            break;
        case 23:
            drawPot(cx, cy + 16, 1.1, "#b5562a");
            break;
        case 24:
            drawBalloon(cx, cy - 4, 15, 0, 1.6);
            break;
        case 25:
            circ(cx - 10, cy + 8, 7);
            fillOut("#2b2b33", 2);
            circ(cx + 10, cy + 8, 7);
            fillOut("#2b2b33", 2);
            rrect(cx - 16, cy - 4, 32, 9, 4);
            fillOut("#ff7a2a", 2);
            break;
        case 26:
            ctx.beginPath();
            ctx.moveTo(cx - 12, cy + 16);
            ctx.lineTo(cx - 12, cy - 2);
            ctx.arc(cx, cy - 2, 12, Math.PI, 0);
            ctx.lineTo(cx + 12, cy + 16);
            ctx.closePath();
            fillOut("#1c1c24", 2);
            ctx.fillStyle = "#ffd23a";
            ell(cx, cy + 2, 3, 6);
            ctx.fill();
            break;
        case 27:
            for (let k = 0; k < 3; k++) {
                ctx.beginPath();
                const x = cx - 14 + k * 14;
                ctx.moveTo(x, cy - 8);
                ctx.lineTo(x + 7, cy);
                ctx.lineTo(x, cy + 8);
                ctx.lineTo(x - 7, cy);
                ctx.closePath();
                fillOut("#e8b85a", 1.6);
                ctx.fillStyle = "#7cb342";
                circ(x, cy, 2.5);
                ctx.fill();
            }
            break;
        case 28:
            ell(cx, cy + 2, 20, 9);
            fillOut("#e8c27a", 2);
            ell(cx, cy + 2, 15, 6);
            ctx.fillStyle = "#b5422a";
            ctx.fill();
            ctx.fillStyle = "#3c9a3c";
            circ(cx - 5, cy + 1, 2);
            ctx.fill();
            circ(cx + 6, cy + 3, 2);
            ctx.fill();
            break;
        case 29:
            rrect(cx - 15, cy - 10, 30, 22, 3);
            fillOut("#f2d68a", 2);
            ctx.strokeStyle = "#c98a3a";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - 15, cy + 1);
            ctx.lineTo(cx + 15, cy + 1);
            ctx.moveTo(cx, cy - 10);
            ctx.lineTo(cx, cy + 12);
            ctx.stroke();
            ctx.fillStyle = "#7cb342";
            for (let k = 0; k < 4; k++) {
                circ(cx - 9 + k * 6, cy - 4, 1.6);
                ctx.fill();
            }
            break;
        case 30:
            rrect(cx - 10, cy - 6, 20, 18, 4);
            fillOut("#ffffff", 2);
            ctx.fillStyle = "#a8743a";
            ell(cx, cy - 5, 8, 2.5);
            ctx.fill();
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx + 12, cy + 2, 5, -Math.PI / 2, Math.PI / 2);
            ctx.stroke();
            break;
        case 31:
            ctx.beginPath();
            ctx.moveTo(cx - 16, cy - 6);
            ctx.quadraticCurveTo(cx + 4, cy - 10, cx + 18, cy + 12);
            ctx.quadraticCurveTo(cx, cy + 4, cx - 16, cy + 2);
            ctx.closePath();
            fillOut("#c0392b", 2);
            limbO([[cx - 16, cy - 2], [cx - 22, cy - 8]], 3, "#2e9e5b");
            break;
        case 32:
            drawMini(5, cx, cy, -0.3);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1.6, 1.6);
            ctx.translate(-cx, -cy);
            drawMini(5, cx, cy, -0.3);
            ctx.restore();
            break;
        case 33:
            ctx.save();
            ctx.translate(cx, cy + 6);
            ell(0, 0, 14, 7);
            fillOut("#ffffff", 2);
            limbO([[-8, -2], [-12, -14], [-6, -18]], 4, "#ffffff");
            ctx.fillStyle = "#ff8a2a";
            ctx.beginPath();
            ctx.moveTo(-6, -19);
            ctx.lineTo(-1, -17);
            ctx.lineTo(-6, -15);
            ctx.fill();
            ctx.restore();
            break;
        case 34:
            ctx.fillStyle = "#e6e6e6";
            ctx.fillRect(cx - 2.5, cy - 6, 5, 24);
            ell(cx, cy - 10, 11, 7);
            fillOut("#d6dbe6", 1.8);
            ctx.fillStyle = "#e6e6e6";
            ctx.fillRect(cx - 1, cy - 24, 2, 8);
            break;
        case 35:
            circ(cx, cy + 2, 14);
            fillOut("#ffffff", 2);
            for (const dx of [-9, 5]) {
                ctx.beginPath();
                ctx.moveTo(cx + dx - 2, cy - 8);
                ctx.lineTo(cx + dx + 2, cy - 20);
                ctx.lineTo(cx + dx + 8, cy - 9);
                ctx.closePath();
                fillOut("#ffffff", 1.6);
            }
            ctx.fillStyle = "#4aa3e0";
            circ(cx - 5, cy, 2.6);
            ctx.fill();
            ctx.fillStyle = "#f2c14e";
            circ(cx + 5, cy, 2.6);
            ctx.fill();
            break;
        default:
            ctx.beginPath();
            ctx.moveTo(cx - 16, cy);
            ctx.lineTo(cx, cy - 14);
            ctx.lineTo(cx + 16, cy);
            ctx.closePath();
            fillOut("#c0392b", 2);
            rrect(cx - 12, cy, 24, 16, 1);
            fillOut("#f4e3b0", 2);
            rrect(cx - 4, cy + 4, 8, 12, 1);
            fillOut("#2e7d4f", 1.5);
            break;
    }
}
// ---------- Lokma Lütfi: hikâye girişi, yıldızlar, albüm, sofra sonu ----------
export const HERO = "Lokma Lütfi";
const STORY_KEY = "mok_hikaye_goruldu";
/** Hikâye kareleri: alt yazı + konuşma balonu */
const STORY = [
    { cap: "Bu, Lokma Lütfi. Burnu o kadar büyük ki kilometrelerce öteden yemek kokusu alır.", say: "Mmm... bu koku da ne?" },
    { cap: "Gördüğü her yemekten bir lokma aşırmadan duramaz...", say: "Çıtır!" },
    { cap: "Ama bu sefer lokmasını aldığı patates... dev Paris'miş!", say: "HEEY! O BENİMDİ, LÜTFİİİ!" },
    { cap: "Lütfi metroya dalar. Türkiye'yi dolaşan büyük kaçış başlıyor!", say: "Kaçış başladı!" },
];
const storySkip = { x: 0, y: 0, w: 0, h: 0 };
function storyOn() { return g.story >= 0; }
function startStory() { g.story = 0; g.storyT = 0; }
function endStory() {
    g.story = -1;
    g.storyT = 0;
    setStr(STORY_KEY, "1");
    g.startedAt = performance.now();
    music.start(0);
}
function storyTap(wx, wy) {
    const b = storySkip;
    if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) {
        endStory();
        return;
    }
    if (g.storyT < 0.35)
        return;
    sfx.swish();
    if (g.story >= STORY.length - 1)
        endStory();
    else {
        g.story++;
        g.storyT = 0;
    }
}
function drawFry(x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    rrect(-2, -9, 4, 18, 1.5);
    fillOut("#f7c84a", 1.6);
    ctx.restore();
}
/** Patates kızartması arabası */
function drawFryCart(cx, base) {
    ctx.fillStyle = "#6b6b74";
    ctx.fillRect(cx - 62, base - 160, 5, 100);
    ctx.fillRect(cx + 57, base - 160, 5, 100);
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 74, base - 176, 148, 24);
    ctx.clip();
    for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "#fff" : "#e8433a";
        ctx.fillRect(cx - 74 + i * 18.5, base - 176, 18.5, 24);
    }
    ctx.restore();
    rrect(cx - 74, base - 176, 148, 24, 3);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(cx - 64.75 + i * 18.5, base - 152, 9.25, 0, Math.PI);
        fillOut(i % 2 ? "#fff" : "#e8433a", 2);
    }
    // tezgâh: kızartma sepeti
    rrect(cx - 40, base - 92, 54, 16, 3);
    fillOut("#9aa3ad", 2);
    for (let i = 0; i < 9; i++)
        drawFry(cx - 34 + i * 5.5, base - 96 - (i % 3) * 3, (i - 4) * 0.12);
    rrect(cx + 22, base - 98, 14, 22, 2);
    fillOut("#f3e2b8", 1.8);
    rrect(cx - 66, base - 78, 132, 54, 6);
    fillOut("#d8423a", 2.5);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    font(16, "900");
    ctx.fillText("PATATES", cx, base - 51);
    for (const wx of [cx - 40, cx + 40]) {
        circ(wx, base - 14, 13);
        fillOut("#3a3a44", 2.5);
        circ(wx, base - 14, 4);
        fillOut("#c9ccd3", 1.5);
    }
}
/** Koku dalgaları: kaynaktan buruna doğru */
function drawSmell(x0, x1, y) {
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(255, 214, 140, ${0.75 - i * 0.18})`;
        ctx.beginPath();
        for (let x = x0; x >= x1; x -= 6) {
            const yy = y + (i - 1) * 11 + Math.sin(x * 0.06 + g.time * 5 + i) * 5;
            if (x === x0)
                ctx.moveTo(x, yy);
            else
                ctx.lineTo(x, yy);
        }
        ctx.stroke();
    }
}
function drawLutfi(x, footY, s, phase, pose, danger) {
    ctx.save();
    ctx.translate(x, footY);
    ctx.scale(s, s);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ell(0, 1, 18, 3.5);
    ctx.fill();
    drawRunnerBody(0, 0, phase, pose, danger);
    ctx.restore();
}
function drawCaption(text, page, pages) {
    const h = 54, y = viewH - h - safe.bottom;
    ctx.fillStyle = "rgba(13, 15, 21, 0.82)";
    ctx.fillRect(0, y, viewW, h + safe.bottom);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    const left = 16 + safe.left, skipW = 92;
    fitText(text, viewW - left - skipW - 70 - safe.right, 17, "800");
    ctx.fillText(text, left, y + h / 2);
    // sayfa noktaları
    for (let i = 0; i < pages; i++) {
        ctx.fillStyle = i === page ? "#ffcf6e" : "rgba(255,255,255,0.3)";
        circ(viewW - safe.right - skipW - 42 + i * 10, y + h / 2, 3);
        ctx.fill();
    }
    // Atla düğmesi
    storySkip.w = skipW - 12;
    storySkip.h = 34;
    storySkip.x = viewW - safe.right - skipW;
    storySkip.y = y + (h - 34) / 2;
    rrect(storySkip.x, storySkip.y, storySkip.w, storySkip.h, 10);
    fillOut("#2f3852", 2);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    font(15, "900");
    ctx.fillText("Atla ▶▶", storySkip.x + storySkip.w / 2, storySkip.y + 18);
    if (g.storyT > 1.2) {
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(g.time * 4);
        rrect(viewW / 2 - 78, y - 34, 156, 26, 13);
        ctx.fillStyle = "rgba(13,15,21,0.75)";
        ctx.fill();
        ctx.fillStyle = "#ffcf6e";
        font(14, "800");
        ctx.fillText("Devam için dokun ▶", viewW / 2, y - 20);
        ctx.globalAlpha = 1;
    }
}
/** Hikâye kareleri 0–2 (3. kare oyunun ilk karesinin üstüne çizilir) */
function drawStory() {
    const p = g.story, t = g.storyT;
    const sky = g.sky;
    g.sky = 0;
    drawAnkaraSky();
    drawAnkaraWorld(40 + (p === 0 ? t * 30 : 120));
    ctx.fillStyle = "#8a8478";
    ctx.fillRect(0, groundY, viewW, viewH - groundY);
    ctx.fillStyle = "#a39d90";
    ctx.fillRect(0, groundY, viewW, 6);
    g.sky = sky;
    const S = 1.9;
    if (p === 0) {
        const lx = viewW * 0.3 + Math.min(1, t / 2) * 30;
        drawSmell(viewW + 10, lx + 36 * S, groundY - 58 * S);
        drawLutfi(lx, groundY, S, g.time * 7, "run", 0);
        speech(lx + 120, groundY - 175, STORY[0].say);
    }
    else if (p === 1) {
        const cx = viewW * 0.58;
        drawParis(cx - 150, groundY, g.time, 0, 0);
        drawFryCart(cx, groundY);
        speech(cx - 70, groundY - 230, "Taze patates! Sıcak sıcak!");
        const lx = cx + 115, k = Math.min(1, t / 0.6);
        drawLutfi(lx, groundY, S, 0.8, "air", 0);
        // uzanan el: sepetten bir kızartma kapar
        const hx = lx - 30 + 14 * k, hy = groundY - 96 - 10 * k;
        drawFry(hx, hy, -0.6);
        if (t > 0.6) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (t - 0.6) * 4);
            font(30, "900");
            ctx.textAlign = "center";
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 6;
            ctx.strokeText(STORY[1].say, lx + 10, groundY - 190);
            ctx.fillStyle = "#ffe15a";
            ctx.fillText(STORY[1].say, lx + 10, groundY - 190);
            ctx.restore();
        }
    }
    else {
        const cx = viewW * 0.58;
        drawFryCart(cx, groundY);
        const jump = Math.min(1, t / 0.4);
        drawParis(viewW * 0.22, groundY - Math.sin(Math.PI * jump) * 20, g.time * 1.6, 1, 0);
        speech(viewW * 0.22 + 150, groundY - 240, STORY[2].say);
        const lx = cx + 120, hop = Math.abs(Math.sin(g.time * 9)) * 14;
        drawLutfi(lx, groundY - hop, S, 0, "air", 1);
        drawFry(lx + 22 * S, groundY - hop - 52 * S, 1.3); // ağzında kızartma
        if (t < 0.5) {
            ctx.fillStyle = "rgba(255,255,255," + (0.5 - t) + ")";
            ctx.fillRect(0, 0, viewW, viewH);
        }
    }
    drawCaption(STORY[p].cap, p, STORY.length);
}
/** 3. kare: oyunun ilk karesinin üstüne konuşma + alt yazı */
function drawStoryOverlay() {
    speech(runnerX + 70, groundY - 120, STORY[3].say);
    drawCaption(STORY[3].cap, 3, STORY.length);
}
// ---------- Yıldızlar: bölüm sonunda bu bölümde toplanan çereze göre 1–3 yıldız ----------
const STAR_KEY = (n) => "mok_cerez_yildiz_" + n;
/** Bölüm başına [2 yıldız, 3 yıldız] için gereken çerez */
const STAR_COOKIES = [[0, 0], [190, 250], [125, 165], [125, 165], [125, 165], [125, 165], [125, 165], [125, 165]];
export function levelStars(n) { return Math.max(0, Math.min(3, getNum(STAR_KEY(n), 0))); }
function awardStars() {
    const lv = g.level, c = g.cookies - g.lvCookies;
    const n = 1 + (c >= STAR_COOKIES[lv][0] ? 1 : 0) + (c >= STAR_COOKIES[lv][1] ? 1 : 0);
    g.starN = n;
    g.starT = 0;
    g.starC = c;
    if (n > levelStars(lv))
        setNum(STAR_KEY(lv), n);
}
function drawStars() {
    const t = g.starT - 0.8; // bölüm sonu yazısı geçince
    if (g.starT < 0 || t < 0 || t > 3.2)
        return;
    const cx = viewW / 2, cy = 96;
    ctx.globalAlpha = t > 2.7 ? Math.max(0, (3.2 - t) / 0.5) : 1;
    rrect(cx - 105, cy - 34, 210, 80, 16);
    ctx.fillStyle = "rgba(13,15,21,0.7)";
    ctx.fill();
    for (let i = 0; i < 3; i++) {
        const k = Math.max(0, Math.min(1, (t - i * 0.25) / 0.3));
        const sc = k < 1 ? k * 1.3 : 1 + Math.max(0, 0.3 - (t - i * 0.25 - 0.3));
        const x = cx + (i - 1) * 56, y = cy - (i === 1 ? 6 : 0);
        ctx.fillStyle = "#3a4560";
        star(x, y, 24, -Math.PI / 2);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3;
        ctx.stroke();
        if (i < g.starN && k > 0) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(sc, sc);
            ctx.fillStyle = "#ffcf3a";
            star(0, 0, 24, -Math.PI / 2);
            ctx.strokeStyle = OUT;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = "rgba(255,255,255,0.6)";
            star(-5, -5, 6, -Math.PI / 2);
            ctx.restore();
        }
    }
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    font(14, "800");
    ctx.fillText("🍪 " + g.starC + " çerez", cx, cy + 34);
    ctx.globalAlpha = 1;
}
// ---------- Lütfi koşarken arada bir laf eder ----------
const LINES = ["Bir lokmaydı yahu!", "Kaçarken bile acıktım!", "Burnum yine başımı yaktı!", "Bir dahaki sefere sadece koklayacağım!", "Mis gibi kokuyor ama vakit yok!", "Çerez de lokma sayılır mı?"];
const LV_LINES = ["", "Bir patates için bu kadar mı?", "Pastırmanın çemeni hâlâ burnumda!", "Hamsi tavası değdi ama!", "Simidin susamı dişime kaldı!", "Testi kebabı fokurduyordu, dayanamadım!", "Acı biber burnumu yaktı!", "Evim, evim, güzel evim!"];
function updateLine(dt) {
    if (g.lineLife > 0) {
        g.lineLife -= dt;
        return;
    }
    g.lineT -= dt;
    if (g.lineT > 0)
        return;
    const busy = g.dark >= 0 || (g.train && g.train.x > runnerX) || g.slide > 0 || g.caught >= 0;
    if (busy) {
        g.lineT = 2;
        return;
    }
    g.line = Math.random() < 0.4 ? LV_LINES[g.level] : LINES[Math.floor(Math.random() * LINES.length)];
    g.lineLife = 2.4;
    g.lineT = 14 + Math.random() * 9;
}
function drawLine() {
    if (g.lineLife <= 0 || g.caught >= 0 || g.win >= 0 || g.board >= 0)
        return;
    ctx.globalAlpha = Math.min(1, g.lineLife * 3, (2.4 - g.lineLife) * 6);
    font(16, "900");
    const w = ctx.measureText(g.line).width + 22;
    speech(Math.min(viewW - safe.right - w / 2 - 8, runnerX + 30 + w / 2), groundY - g.runY - 108, g.line);
    ctx.globalAlpha = 1;
}
// ---------- Albüm: her bitirilen bölümün kovalayanı (ve en sonda Lütfi'nin kendisi) ----------
export const ALBUM = [
    { ad: "Paris", soz: "Patatesimi geri ver! Ketçapsız hem de!" },
    { ad: "Çemen Paşa", soz: "Çemenim yakar, kaçamazsın gari!" },
    { ad: "Hamsi Reis", soz: "Ula uşağum, hamsi çalunur mi?" },
    { ad: "Simit Ağa", soz: "Susamlarımı saydım, biri eksik!" },
    { ad: "Testi Paşa", soz: "Kırılırım ama bırakmam!" },
    { ad: "Lahmacun Efendi", soz: "Acılı mı olsun, acısız mı? Fark etmez, yakalarım!" },
    { ad: HERO, soz: "Bir lokmaydı yahu! Artık paylaşıyorum." },
];
/** Albüm kartının resmi: kilitliyse siyah gölge */
export function drawAlbumPortrait(c, w, h, n, locked) {
    const saved = { ctx, time: g.time, level: g.level, win: g.win, slip: g.slip };
    ctx = c;
    g.time = 0.3;
    g.win = -1;
    g.slip = -1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    const s = h / 225;
    c.setTransform(s, 0, 0, s, w / 2, h - 8 * s);
    hideNames = true;
    const fns = [drawParis, drawCemen, drawHamsi, drawSimit, drawTesti, drawLahmacun];
    if (n <= 6) {
        g.level = n;
        ctx.save();
        ctx.scale(0.95, 0.95);
        fns[n - 1](0, 0, 0.3, 0.3, 0);
        ctx.restore();
    }
    else {
        g.level = 1;
        ctx.save();
        ctx.scale(2.6, 2.6);
        drawRunnerBody(0, 0, 0, "air", 0);
        ctx.restore();
    }
    hideNames = false;
    if (locked) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = "source-atop";
        c.fillStyle = "#11141d";
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = "source-over";
    }
    ctx = saved.ctx;
    g.time = saved.time;
    g.level = saved.level;
    g.win = saved.win;
    g.slip = saved.slip;
}
// ---------- Final sonrası: hep beraber sofra ----------
function drawSofra() {
    const s = g.sofra;
    // oda
    ctx.fillStyle = "#f1d7a6";
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = "rgba(200, 150, 90, 0.25)";
    for (let x = 0; x < viewW; x += 36)
        ctx.fillRect(x, 0, 14, groundY - 40);
    ctx.fillStyle = "#9a6a3a";
    ctx.fillRect(0, groundY - 40, viewW, viewH);
    ctx.fillStyle = "#86592f";
    for (let x = 0; x < viewW; x += 60)
        ctx.fillRect(x, groundY - 40, 3, viewH);
    // pencere + lamba
    rrect(viewW * 0.08, 40, 110, 80, 6);
    fillOut("#bfe3f7", 3);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(viewW * 0.08 + 55, 40);
    ctx.lineTo(viewW * 0.08 + 55, 120);
    ctx.stroke();
    ctx.fillStyle = "#5a4a3a";
    ctx.fillRect(viewW / 2 - 1.5, 0, 3, 34);
    ctx.beginPath();
    ctx.moveTo(viewW / 2 - 30, 52);
    ctx.lineTo(viewW / 2 + 30, 52);
    ctx.lineTo(viewW / 2 + 16, 30);
    ctx.lineTo(viewW / 2 - 16, 30);
    ctx.closePath();
    fillOut("#ffcf6e", 2.5);
    ctx.fillStyle = "rgba(255, 220, 140, 0.18)";
    ctx.beginPath();
    ctx.moveTo(viewW / 2 - 30, 52);
    ctx.lineTo(viewW / 2 + 30, 52);
    ctx.lineTo(viewW / 2 + 200, groundY);
    ctx.lineTo(viewW / 2 - 200, groundY);
    ctx.closePath();
    ctx.fill();
    // misafirler masanın arkasında (ayakları masanın arkasında kalır)
    const tableY = groundY - 70, L = viewW * 0.1, R = viewW * 0.9, span = R - L;
    const guests = [
        [0.05, 0.6, drawCemen], [0.2, 0.6, drawHamsi], [0.35, 0.68, drawParis], [0.65, 0.6, drawSimit], [0.8, 0.6, drawTesti], [0.95, 0.58, drawLahmacun],
    ];
    hideNames = true;
    const cheer = s >= 3.2; // davetten sonra hepsi sevinçle kollarını kaldırır
    for (const [fx, sc, fn] of guests) {
        ctx.save();
        ctx.translate(L + span * fx, tableY + 42);
        ctx.scale(sc, sc);
        fn(0, 0, g.time * 0.5 + fx * 3, 0, cheer ? 2 : 0);
        ctx.restore();
    }
    hideNames = false;
    // Lütfi ortada, kollarını açmış
    drawLutfi(L + span * 0.5, tableY + 30, 1.7, 0, "air", 0);
    // masa
    rrect(L - 10, tableY, span + 20, 20, 6);
    fillOut("#ffffff", 2.5);
    ctx.save();
    rrect(L - 10, tableY, span + 20, 70, 6);
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(L - 10, tableY, span + 20, 70);
    for (let x = L - 10, i = 0; x < R + 10; x += 16, i++)
        for (let y = tableY, j = 0; y < tableY + 70; y += 16, j++) {
            if ((i + j) % 2 === 0) {
                ctx.fillStyle = "#e8433a";
                ctx.fillRect(x, y, 16, 16);
            }
        }
    ctx.restore();
    rrect(L - 10, tableY, span + 20, 70, 6);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // yemekler: tabaklar, çay bardakları
    const foods = [0, 3, 2, 5, 1, 4, 3, 0];
    for (let i = 0; i < foods.length; i++) {
        const x = L + 20 + (span - 40) * (i / (foods.length - 1));
        ell(x, tableY + 2, 20, 6);
        fillOut("#f6f6f6", 2);
        drawMini(foods[i], x, tableY - 6, (i - 3) * 0.2);
        if (i % 2 === 1) {
            rrect(x + 22, tableY - 16, 9, 16, 2);
            fillOut("#c0392b", 1.6);
            ctx.fillStyle = "rgba(255,255,255,0.5)";
            ctx.fillRect(x + 24, tableY - 13, 2, 9);
        }
    }
    // konuşmalar
    const lx = L + span * 0.5;
    if (s > 0.5 && s < 3.2)
        speech(lx + 90, tableY - 150, "Kusura bakmayın... bir lokma diye diye...");
    else if (s >= 3.2 && s < 6)
        speech(lx + 90, tableY - 150, "Hadi hep beraber sofraya!");
    if (s >= 6 && s < 8.6)
        speech(L + span * 0.36 + 70, tableY - 160, "Afiyet olsun!");
    if (s >= 6.6 && s < 8.6)
        speech(Math.min(viewW - 80, L + span * 0.8 + 60), tableY - 120, "Eline sağlık!");
    // başlık + mesaj
    if (s > 1) {
        ctx.globalAlpha = Math.min(1, (s - 1) / 0.6);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const msg = "Aşırmak yok, paylaşmak var!";
        font(24, "900");
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 6;
        ctx.strokeText(msg, viewW / 2, viewH - 28 - safe.bottom);
        ctx.fillStyle = "#ffcf6e";
        ctx.fillText(msg, viewW / 2, viewH - 28 - safe.bottom);
        ctx.globalAlpha = 1;
    }
}
function updateSofra(dt) {
    const prev = g.sofra;
    g.sofra += dt;
    const at = (x) => prev < x && g.sofra >= x;
    if (at(0.3))
        sfx.door();
    if (at(3.2))
        sfx.fanfare();
    if (at(6))
        sfx.laugh();
    if (g.sofra > 3.2 && g.sofra < 6 && Math.random() < 0.3)
        confetti();
    updateParts(dt, 0);
    if (g.sofra >= 9.4)
        endGame();
}
// ---------- HUD ----------
function drawHUD() {
    const top = safe.top + 10, left = safe.left + 12;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    font(26, "900");
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillText(String(g.score), left + 2, top + 2);
    ctx.fillStyle = "#fff";
    ctx.fillText(String(g.score), left, top);
    font(13, "700");
    ctx.fillStyle = "#a9b1c7";
    ctx.fillText("Rekor " + Math.max(getBestCached(), g.score) + "  ·  🍪 " + g.cookies, left, top + 30);
    // Paris yakınlık göstergesi (sağ üst, duraklat düğmesinin solunda)
    const btn = 116 / scale; // duraklat + ses düğmeleri
    const mw = Math.min(130, viewW * 0.26), mh = 12;
    const mx = viewW - safe.right - btn - mw - 8, my = top + 8;
    const danger = g.board >= 0 || g.win >= 0 ? 0 : dangerLevel();
    font(12, "800");
    ctx.textAlign = "right";
    ctx.fillStyle = danger > 0.7 ? "#ff6b5b" : "#e6e9f2";
    ctx.fillText(CHASER[g.level], mx + mw, my + mh + 4);
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    rrect(mx, my, mw, mh, 6);
    ctx.fill();
    ctx.fillStyle = danger > 0.7 ? "#ff4b3a" : danger > 0.45 ? "#ffb347" : "#7cf29a";
    rrect(mx, my, Math.max(mh, mw * danger), mh, 6);
    ctx.fill();
    // Durak bilgisi
    const st = g.station, L = stops();
    let text;
    if (g.level === 2) {
        const where = st && !st.passed ? L[st.idx].ad : g.stationIdx < 0 ? "Sonraki: Zirve" : "Sonraki: " + L[g.stationIdx].ad;
        text = "⛰ " + fmtM(altM()) + " m · " + where;
    }
    else if (g.level >= 4) {
        const ic = LV[g.level].icon;
        text = st && !st.passed ? ic + " " + L[st.idx].ad : g.stationIdx < 0 ? ic + " Sonraki: " + LV[g.level].endName : ic + " Sonraki: " + L[g.stationIdx].ad;
    }
    else if (g.level === 3) {
        text = st && !st.passed ? "🍃 " + L[st.idx].ad : g.stationIdx < 0 ? "🌊 Sonraki: Deniz" : "🍃 Sonraki: " + L[g.stationIdx].ad;
    }
    else if (st && !st.passed)
        text = "İstasyon: " + L[st.idx].ad + (st.idx === END1 ? " · metroya bin!" : "");
    else {
        const left = END1 - g.stationIdx;
        text = "Sonraki: " + L[g.stationIdx].ad + (left > 0 && left < 30 ? " · " + L[END1].ad + "'a " + (left + 1) + " durak" : "");
    }
    font(13, "800");
    const tw = ctx.measureText(text).width + 22;
    const chipY = top + 52;
    ctx.fillStyle = "rgba(29,63,128,0.85)";
    rrect(left, chipY, tw, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, left + 11, chipY + 12.5);
    // Duyuru bandı (istasyona girerken / sonraki durak)
    if (g.bannerLife > 0 && g.story < 0) {
        const a = Math.min(1, g.bannerLife * 2.5, (3 - g.bannerLife) * 4);
        ctx.globalAlpha = Math.max(0, a);
        const bh = 58;
        const wallTop = groundY - 230;
        let bw, by;
        if (wallTop - (chipY + 34) >= bh + 10) {
            bw = Math.min(360, viewW - 40);
            by = wallTop - bh - 10;
        }
        else {
            // Yatay ekran: üstte, skor ile Paris göstergesi arasında
            bw = Math.max(200, Math.min(340, viewW - 2 * (left + 165)));
            by = top;
        }
        const bx = (viewW - bw) / 2;
        ctx.fillStyle = "#1d3f80";
        rrect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = g.bannerColor;
        ctx.fillRect(bx + 10, by + bh - 9, bw - 20, 4);
        ctx.fillStyle = "#cfe0ff";
        ctx.textAlign = "center";
        // Üst satır küçük, alt satır büyük
        const small = g.bannerSub.indexOf("İstasyon") === 0 ? g.bannerSub : g.banner;
        const big = g.bannerSub.indexOf("İstasyon") === 0 ? g.banner : g.bannerSub;
        fitText(small, bw - 24, 12, "700");
        ctx.fillText(small, viewW / 2, by + 15);
        ctx.fillStyle = "#fff";
        fitText(big, bw - 24, 24, "900");
        ctx.fillText(big, viewW / 2, by + 34);
        ctx.globalAlpha = 1;
    }
    const hintY = Math.min(viewH - groundY > 90 ? (groundY + viewH) / 2 : groundY + 30, viewH - safe.bottom - 20);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Tren uyarısı: far yanıp söner, "TREN GELİYOR!"
    const tr = g.train;
    if (tr && tr.x > runnerX + 60 && g.caught < 0) {
        const pl = 0.5 + 0.5 * Math.sin(g.time * 5); // yumuşak nabız, yanıp sönme yok
        if (tr.x > viewW - 20) {
            ctx.fillStyle = `rgba(255, 240, 150, ${0.25 + 0.2 * pl})`;
            circ(viewW - safe.right - 4, groundY - 30, 26 + 6 * pl);
            ctx.fill();
            ctx.fillStyle = "#fff7c2";
            circ(viewW - safe.right - 4, groundY - 30, 8);
            ctx.fill();
        }
        // Koşucunun önünde, sağ tarafta (koşucunun üstünü kapatmasın)
        const wy = groundY - 175;
        font(24, "900");
        const t1 = LV[g.level].warn;
        const w1 = ctx.measureText(t1).width + 30;
        const wx = Math.min(viewW - safe.right - w1 / 2 - 10, Math.max(runnerX + 60 + w1 / 2, (runnerX + viewW) / 2 + 30));
        ctx.fillStyle = "#d8423a";
        rrect(wx - w1 / 2, wy - 20, w1, 40, 10);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.fillText(t1, wx, wy + 1);
        font(14, "800");
        ctx.fillStyle = "#ffcf6e";
        const t2 = LV[g.level].warnSub;
        fitText(t2, w1 + 40, 14, "800");
        ctx.fillText(t2, wx, wy + 34);
    }
    // İlk saniyelerde ipucu
    if (g.board >= 0 || g.win >= 0) { /* bölüm sonu: ipucu yok */ }
    else if (g.time < 4.5) {
        ctx.globalAlpha = Math.min(1, 4.5 - g.time);
        font(16, "800");
        ctx.fillStyle = "#ffcf6e";
        ctx.fillText("Dokun = zıpla  ·  Aşağı kaydır = eğil", viewW / 2, hintY);
        ctx.globalAlpha = 1;
    }
    else if (g.duckHint > 0) {
        ctx.globalAlpha = Math.min(1, g.duckHint * 2);
        font(18, "900");
        ctx.fillStyle = "#ffd23a";
        ctx.fillText("⬇ Aşağı kaydır: eğil!", viewW / 2, hintY);
        ctx.globalAlpha = 1;
    }
}
let bestCache = -1;
function getBestCached() { if (bestCache < 0 || state !== "PLAYING")
    bestCache = getBest(); return bestCache; }
function dangerLevel() { return Math.max(0, Math.min(1, 1 - (g.gap - GAP_CATCH) / (GAP_MAX - GAP_CATCH))); }
// ---------- Efekt çizimleri ----------
function drawParts() {
    for (const p of g.parts) {
        const k = Math.max(0, p.life / p.max);
        ctx.globalAlpha = Math.min(1, k * 1.5);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;
        if (p.kind === 0) {
            circ(p.x, p.y, p.size * (1.6 - k * 0.6));
            ctx.fill();
        }
        else if (p.kind === 1)
            star(p.x, p.y, p.size * 1.3, g.time * 6 + p.x);
        else if (p.kind === 2) {
            ctx.lineWidth = 1.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
            ctx.stroke();
        }
        else {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.life * 9);
            ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2);
            ctx.restore();
        }
    }
    ctx.globalAlpha = 1;
}
function star(x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = rot + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.45;
        if (i === 0)
            ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else
            ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
}
/** Çarpınca başının üstünde dönen yıldızlar */
function drawDizzy(x, y) {
    for (let i = 0; i < 3; i++) {
        const a = g.time * 7 + i * 2.09;
        const sx = x + Math.cos(a) * 14, sy = y + Math.sin(a) * 4;
        ctx.fillStyle = OUT;
        star(sx, sy, 5.5, a);
        ctx.fillStyle = "#ffe15a";
        star(sx, sy, 4, a);
    }
}
/** Hızlandıkça ekrandan geçen hız çizgileri */
function drawSpeedLines() {
    const k = Math.min(1, Math.max(0, (g.speed - 380) / 150));
    if (k <= 0 || g.caught >= 0)
        return;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.07 + 0.1 * k})`;
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
        const y = groundY - 30 - ((i * 53) % 190);
        const len = 40 + (i % 3) * 25;
        const x = viewW - ((g.bgOff * 1.6 + i * 137) % (viewW + 200));
        ctx.moveTo(x, y);
        ctx.lineTo(x + len * k, y);
    }
    ctx.stroke();
}
/** Çizgi film konuşma balonu */
function speech(x, y, text) {
    font(16, "900");
    const w = ctx.measureText(text).width + 22, h = 30;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + h / 2 - 2);
    ctx.lineTo(x - 30, y + h / 2 + 16);
    ctx.lineTo(x - 2, y + h / 2 - 2);
    ctx.closePath();
    fillOut("#fff", 2.5);
    rrect(x - w / 2, y - h / 2, w, h, 12);
    fillOut("#fff", 2.5);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 13, y + h / 2 - 4, 10, 5);
    ctx.fillStyle = OUT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 1);
}
/** Yakalanınca elinden düşen çerez külahı */
function drawBag(x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-12, -9);
    ctx.lineTo(12, -9);
    ctx.lineTo(0, 15);
    ctx.closePath();
    fillOut("#f3e2b8", 2.2);
    ctx.strokeStyle = "#c9a76b";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.lineTo(-1, 9);
    ctx.moveTo(5, -9);
    ctx.lineTo(1, 8);
    ctx.stroke();
    for (const [cx, cy] of [[-6, -10], [0, -12], [6, -10]]) {
        circ(cx, cy, 4);
        fillOut("#d9a05b", 1.6);
        ctx.fillStyle = "#5a3a1a";
        circ(cx - 1, cy - 1, 0.9);
        ctx.fill();
        circ(cx + 1.4, cy + 0.8, 0.8);
        ctx.fill();
    }
    ctx.restore();
}
/** Ampul patlayınca karanlık: yalnızca koşucunun telefon feneri aydınlatır, Paris'in gözleri parlar */
function darkLevel() {
    const t = g.dark;
    if (t < 0)
        return 0;
    if (t < 0.15)
        return (t / 0.15) * 0.92;
    if (t < 1.9)
        return 0.92;
    const f = 1 - (t - 1.9) / 0.5;
    return Math.max(0, 0.92 * f); // yavaşça aydınlanır (yanıp sönme yok)
}
function drawDark() {
    const L = darkLevel();
    if (L <= 0)
        return;
    const fy = groundY - g.runY - 40, fx = runnerX + 90;
    const gr = ctx.createRadialGradient(fx, fy + 10, 25, fx, fy + 10, 230);
    gr.addColorStop(0, `rgba(4, 5, 12, ${L * 0.1})`);
    gr.addColorStop(0.5, `rgba(4, 5, 12, ${L * 0.55})`);
    gr.addColorStop(1, `rgba(4, 5, 12, ${L})`);
    ctx.fillStyle = gr;
    ctx.fillRect(-50, -50, viewW + 100, viewH + 100);
    // fener konisi
    ctx.fillStyle = `rgba(255, 244, 190, ${0.09 * L})`;
    ctx.beginPath();
    ctx.moveTo(runnerX + 10, fy - 6);
    ctx.lineTo(runnerX + 300, fy - 90);
    ctx.lineTo(runnerX + 300, groundY + 20);
    ctx.closePath();
    ctx.fill();
    // telefon ışığı
    ctx.fillStyle = `rgba(255, 250, 220, ${L})`;
    circ(runnerX + 10, fy - 6, 2.5);
    ctx.fill();
    // Paris'in karanlıkta parlayan gözleri
    const [e1, e2, ey] = parisEyes;
    for (const ex of [e1, e2]) {
        ctx.fillStyle = `rgba(255, 240, 150, ${0.25 * L})`;
        ell(ex, ey, 15, 17);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 250, 210, ${L})`;
        ell(ex, ey, 10, 12);
        ctx.fill();
        ctx.fillStyle = `rgba(40, 10, 10, ${L})`;
        circ(ex + 4, ey + 2, 4.5);
        ctx.fill();
    }
}
// ---------- Ana çizim ----------
function runnerPose() {
    if (g.slide > 0 && g.runY <= g.floor + 0.5)
        return "slide";
    return g.runY > g.floor + 0.5 ? "air" : "run";
}
function render() {
    const sh = g.shake > 0 ? g.shake * 10 : 0;
    const ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, ox * dpr, oy * dpr);
    if (g.story >= 0 && g.story < 3) {
        drawStory();
        return;
    }
    if (g.sofra >= 0) {
        drawSofra();
        drawParts();
        if (g.fade > 0) {
            ctx.fillStyle = `rgba(8, 10, 16, ${g.fade})`;
            ctx.fillRect(-20, -20, viewW + 40, viewH + 40);
        }
        return;
    }
    // Dar ekranlarda Paris görünür kalsın diye mesafe görsel olarak sıkıştırılır
    const k = Math.min(1, (runnerX - 90) / GAP_MAX);
    const parisRight = runnerX - 18 - g.gap * k;
    const pcx = parisRight - 58;
    const caught = g.caught >= 0 && !g.crash ? g.caught : -1;
    // Yakalanınca kamera Paris'e doğru yakınlaşır
    ctx.save();
    if (caught > 0) {
        const e = Math.min(1, caught / 0.7), z = 1 + 0.22 * e * e * (3 - 2 * e);
        const fx = pcx, fy = groundY - 165;
        ctx.translate(fx, fy);
        ctx.scale(z, z);
        ctx.translate(-fx, -fy);
    }
    const e2 = g.level === 2, e3 = g.level === 3, lv = g.level;
    if (lv >= 4) {
        [drawIstanbulSky, drawKapadokyaSky, drawGuneydoguSky, drawAnkaraSky][lv - 4]();
        applySlope();
        [drawIstanbulWorld, drawKapadokyaWorld, drawGuneydoguWorld, drawAnkaraWorld][lv - 4](g.bgOff);
        if (g.station)
            [drawCheckpoint4, drawCheckpoint5, drawCheckpoint6, drawCheckpoint7][lv - 4](g.station);
        if (g.summit)
            [drawGalata, drawBalloonField, drawGobekli, drawHome][lv - 4](g.summit.x);
    }
    else if (e3) {
        drawKaradenizSky();
        applySlope();
        drawTeaWorld(g.bgOff);
        if (g.station)
            drawCheckpoint3(g.station);
        if (g.summit)
            drawSeaEnd(g.summit.x);
    }
    else if (e2) {
        drawMountainSky();
        applySlope();
        drawSnowWorld(g.bgOff);
        if (g.station)
            drawCheckpoint(g.station);
        if (g.summit)
            drawSummit(g.summit.x);
    }
    else {
        drawBackground(g.bgOff);
        if (g.outdoor)
            drawOutdoor(g.outdoor, g.bgOff);
        drawRails(g.bgOff);
        if (g.station)
            drawStation(g.station);
    }
    for (const o of g.obstacles)
        if (o.x < viewW + 80)
            drawObstacle(o);
    if (g.train) {
        if (lv >= 4)
            [drawTram, drawBalloonTrain, drawTractor, drawBus][lv - 4](g.train);
        else if (e3)
            drawTeaTruck(g.train);
        else if (e2)
            drawRatrak(g.train);
        else
            drawTrain(g.train);
    }
    for (const c of g.treats)
        if (c.x < viewW + 30)
            drawCookie(c.x, c.y, c.spin);
    // 1. bölüm sonu: koşucu metroya biner, kapılar kapanır, tren kalkar
    const et = g.endTrain, bt = g.board;
    const inside = et !== null && bt >= 0.85; // kapılar kapandı: içeride, pencereden el sallar
    const endTr = et ? { x: et.x, len: 2 * CAR_LEN + 10, cars: 2, rode: false, color: hatRengi("M1") } : null;
    if (et && endTr)
        drawTrain(endTr, et.door);
    if (inside && et) {
        const top = groundY - TRAIN_ROOF, wx = et.x + 58;
        ctx.save();
        rrect(wx, top + 14, 44, 28, 5);
        ctx.clip();
        ctx.fillStyle = "#f3e6b8";
        ctx.fillRect(wx, top + 14, 44, 28);
        drawRunnerBody(wx + 20, groundY - 2, 0, "air", 0);
        ctx.fillStyle = "rgba(45,75,110,0.25)";
        ctx.fillRect(wx, top + 14, 44, 28);
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx + 30, top + 40);
        ctx.lineTo(wx + 42, top + 22);
        ctx.stroke();
        ctx.restore();
        rrect(wx, top + 14, 44, 28, 5);
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    const pMode = caught >= 0.45 ? 2 : g.throwT >= 0 ? 1 : 0;
    if (lv >= 4 && g.win >= 0 && g.slip >= 0) {
        if (lv === 4)
            drawSimitEnd(pcx);
        else if (lv === 5) {
            const [x, fy, rot] = testiFall();
            if (g.slip < 1.0) {
                ctx.save();
                ctx.translate(x, fy - 90);
                ctx.rotate(rot);
                ctx.translate(0, 90);
                drawTesti(0, 0, g.time, 0.8, 0);
                ctx.restore();
            }
            else
                drawBrokenTesti(x);
        }
        else if (lv === 6)
            drawLahmacunEnd(pcx);
        else
            drawCrowdEnd(pcx);
    }
    else if (lv === 7 && g.win >= 0) {
        drawCrowd(pcx, groundY, g.time, 0.6, 0);
    }
    else if (e3 && g.win >= 0 && g.slip >= 0) {
        // Hamsi Reis koşucunun üstünden denize atlar (ağa düşünce sahneden çıkar)
        if (g.slip < LEAP_T + 0.9) {
            const [lx, ly, rot] = leapPos();
            ctx.save();
            ctx.translate(lx, ly - 90);
            ctx.rotate(rot);
            ctx.translate(0, 90);
            if (g.slip < LEAP_T)
                drawHamsi(0, 0, g.time, 0.3, 0);
            ctx.restore();
            if (g.slip < LEAP_T)
                speech(Math.min(viewW - 110, lx + 80), Math.max(40, ly - 210), "Denuze döneyrum!");
        }
    }
    else if (g.win >= 0 && g.slip >= 0) {
        // zirvede ayağı kayar, sırtüstü yokuş aşağı kayıp gider
        ctx.save();
        ctx.translate(pcx - slipDist(), groundY);
        ctx.rotate(-Math.min(1.35, g.slip * 4));
        drawCemen(0, 0, 0, 0.2, 0);
        ctx.restore();
        if (g.slip < 1.4)
            speech(Math.max(70, pcx - slipDist() + 70), groundY - 200, "Kayıyooom!");
    }
    else
        drawChaser(pcx, groundY, g.time, g.win >= 0 ? 0.2 : dangerLevel(), pMode);
    if (g.board >= 0.9 && g.board < 3.3 && g.gap === BOARD_GAP)
        speech(pcx + 92, groundY - 205, g.board < 2.2 ? "Dur! Aç kapıyı!" : "Kaçtı!!");
    if (g.win > 0.5 && g.slip < 0)
        speech(pcx + 92, groundY - 205, LV[lv].pant);
    if (lv === 5 && g.win >= 0 && g.slip >= 1.0 && g.slip < 3.5)
        speech(Math.min(viewW - 100, testiFall()[0] + 80), groundY - 140, "Çömleğim!");
    if (caught >= 0.45) {
        // Kovalayan adamı başının üstünde tutuyor: bacaklar çırpınıyor
        const pcy = groundY - 98 - Math.abs(Math.sin(g.time * 14)) * 4;
        ctx.save();
        ctx.translate(pcx - 32, pcy - 96);
        ctx.rotate(Math.PI / 2 + Math.sin(g.time * 16) * 0.07);
        hideBag = true;
        drawRunnerBody(0, 0, g.time * 28, "run", 1);
        hideBag = false;
        ctx.restore();
        if (caught > 0.6)
            speech(pcx + 70, pcy - 150, LV[lv].caught);
    }
    else if (g.crash && g.fly) {
        // Trene çarpınca savrulup takla atar, yere düşünce yıldızlar
        const f = g.fly;
        ctx.save();
        const lying = f.y <= 0 && f.vy === 0; // sırtüstü yerde
        ctx.translate(f.x, lying ? groundY - 10 : groundY - f.y - 32);
        ctx.rotate(-f.rot);
        drawRunnerBody(0, 32, 0, "air", 1);
        ctx.restore();
        if (lying)
            drawDizzy(f.x - 26, groundY - 30);
        if (g.caught > 1.0)
            speech(pcx + 120, groundY - 215, "Hah hah!");
    }
    else if (bt >= 0) {
        if (!inside && et) {
            // kapıya doğru küçük bir sıçrayış, sonra kapı aralığında
            const k = Math.min(1, bt / 0.3);
            drawRunnerBody(et.x + DOOR_X - 2, groundY - 12 * k - Math.sin(Math.PI * k) * 26, g.phase, k < 1 ? "air" : "run", 0);
        }
    }
    else if (e3 && g.win >= 4.6) {
        // balıkçı kayığına atlar
        const [bx, by] = boatDeck();
        const k = Math.min(1, (g.win - 4.6) / 0.6);
        drawRunner(runnerX + (bx - runnerX) * k, groundY + (by - groundY) * k - Math.sin(Math.PI * k) * 90, g.phase, k < 1 ? "air" : "run", false);
    }
    else if (lv === 5 && g.win >= 0) {
        // balon sepetine atlar, balonla yükselir
        const bx = endX() + 110, k = Math.min(1, Math.max(0, g.win - 0.3) / 0.6);
        const fy = groundY - balloonRise() - 30;
        if (k < 1)
            drawRunner(runnerX + (bx - runnerX) * k, groundY + (fy - groundY) * k - Math.sin(Math.PI * k) * 110, g.phase, "air", false);
        else
            drawRunnerBody(bx, fy, 0, "air", 0);
        drawBalloonBasketFront(endX());
    }
    else if (lv === 7 && g.win >= 0) {
        // kapıdan içeri koşar
        const dx = endX() + 160, k = Math.min(1, Math.max(0, g.win - 0.2) / 0.7);
        if (k < 1)
            drawRunner(runnerX + (dx - runnerX) * k, groundY, g.time * 14, "run", false);
    }
    else if (e2 && g.win >= 3.0) {
        // yamaç paraşütü: koşucu kanadın altında sağa yukarı süzülür
        const gx = runnerX + glideX(), gy = groundY - g.runY;
        drawParaWing(gx + 4, gy);
        drawRunner(gx, gy, 0, "air", false);
    }
    else if (g.win >= 0) {
        drawRunner(runnerX, groundY - g.runY, g.phase, "air", false);
    }
    else {
        drawRunner(runnerX, groundY - g.runY, g.phase, runnerPose(), g.stumble > 0);
        if (g.stumble > 0)
            drawDizzy(runnerX + 2, groundY - g.runY - (runnerPose() === "slide" ? 40 : 76));
    }
    if (g.bag)
        drawBag(g.bag.x, g.bag.y, g.bag.rot);
    drawParts();
    drawSpeedLines();
    if (lv === 1 || lv === 5 || lv === 7)
        drawDark();
    if (lv === 5)
        drawUnderground();
    ctx.restore();
    if (lv === 4)
        drawLodos();
    if (lv === 6)
        drawMirage();
    if (e2) {
        drawSnowfall(40, 1, 0.75);
        drawBlizzard();
    }
    if (e3)
        drawFog();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    for (const p of g.popups) {
        ctx.globalAlpha = Math.min(1, p.life * 2);
        const sc = 1 + Math.max(0, p.life - 0.75) * 2.5; // belirirken hafifçe büyür
        font(17 * sc, "900");
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 4;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    drawLine();
    if (state === "PLAYING")
        drawHUD();
    drawStars();
    // Tehlike: kenarlarda kırmızı parıltı
    const danger = dangerLevel();
    if (state === "PLAYING" && danger > 0.55 && g.board < 0 && g.win < 0) {
        // kalp atışı gibi nabız: soldan (Paris'in tarafından) kırmızı gölge
        const beat = Math.pow(Math.max(0, Math.sin(g.time * (5 + danger * 2))), 4);
        const a = (danger - 0.55) * (0.6 + beat * 0.35);
        const vg = ctx.createLinearGradient(0, 0, 140, 0);
        vg.addColorStop(0, `rgba(255, 30, 20, ${Math.min(0.6, a)})`);
        vg.addColorStop(1, "rgba(255, 30, 20, 0)");
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, 140, viewH);
        const vt = ctx.createLinearGradient(0, 0, 0, 40);
        vt.addColorStop(0, `rgba(255, 30, 20, ${Math.min(0.35, a * 0.6)})`);
        vt.addColorStop(1, "rgba(255, 30, 20, 0)");
        ctx.fillStyle = vt;
        ctx.fillRect(0, 0, viewW, 40);
    }
    // Bölüm geçişi: karartma + başlık
    if (g.fade > 0) {
        ctx.fillStyle = `rgba(8, 10, 16, ${g.fade})`;
        ctx.fillRect(-20, -20, viewW + 40, viewH + 40);
    }
    if (g.fade > 0 && !(g.level === LAST_LEVEL && g.win >= 0)) {
        ctx.globalAlpha = Math.min(1, g.fade * 1.4);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        // giden bölümün sonunda: sıradaki bölümün adı; yeni bölümün başında: onun adı
        const leaving = g.board >= 0 || g.win >= 0;
        const to = g.board >= 0 ? 2 : leaving ? Math.min(LAST_LEVEL, g.level + 1) : g.level;
        const top = g.board >= 0 ? LV[1].leave : leaving ? LV[g.level].leave : LV[to].yer;
        const sub = LV[to].fadeSub;
        font(18, "800");
        ctx.fillStyle = "#a9b1c7";
        ctx.fillText(top, viewW / 2, viewH / 2 - 54);
        font(44, "900");
        ctx.fillStyle = "#ffcf6e";
        ctx.fillText(to + ". BÖLÜM", viewW / 2, viewH / 2 - 10);
        font(20, "800");
        ctx.fillStyle = "#ffffff";
        fitText(sub, viewW - 40, 20, "800");
        ctx.fillText(sub, viewW / 2, viewH / 2 + 32);
        ctx.globalAlpha = 1;
    }
    if (g.story === 3)
        drawStoryOverlay();
}
// ---------- Kabuk bağlantısı ----------
// Dokunuş: basınca zıplar; parmak aşağı kaydırılırsa eğilir (havadaysa hızla iner).
const swipe = { id: -1, x: 0, y: 0, done: false };
const game = {
    id: "cerez-kacisi",
    title: "Metrodan Kaçış",
    subtitle: "Lokma Lütfi'nin büyük kaçışı: 7 bölüm, Ankara'dan Urfa'ya!",
    bestKey: KEYS.cerezBest,
    start(c) {
        host = c;
        ctx = c.ctx;
        state = "PLAYING";
        bestCache = -1;
        swipe.id = -1;
        layout();
        const b = Number(c.params.bolum);
        const lvl = b >= 1 && b <= openLevel() ? Math.floor(b) : 1;
        resetGame(lvl);
        if (lvl === 1 && (c.params.hikaye || getStr(STORY_KEY) !== "1"))
            startStory();
        else
            music.start(lvl - 1);
    },
    update(dt) {
        // Eski oyundaki gibi kare süresi en fazla 0.05 sn
        if (state === "PLAYING")
            update(Math.min(0.05, dt));
    },
    render() { render(); },
    onPointer(e) {
        if (e.type === "pointerdown" && g.story >= 0) {
            if (host) {
                const p = host.toWorld(e, K);
                storyTap(p.x, p.y);
            }
            return;
        }
        if (e.type === "pointerdown" && g.sofra > 1.5 && state === "PLAYING") {
            endGame();
            return;
        }
        if (e.type === "pointerdown") {
            swipe.id = e.pointerId;
            swipe.x = e.clientX;
            swipe.y = e.clientY;
            swipe.done = false;
            jump();
        }
        else if (e.type === "pointermove") {
            if (e.pointerId !== swipe.id || swipe.done)
                return;
            const dy = e.clientY - swipe.y, dx = e.clientX - swipe.x;
            if (dy > 24 && dy > Math.abs(dx)) {
                swipe.done = true;
                duck();
            }
        }
        else if (e.pointerId === swipe.id)
            swipe.id = -1;
    },
    onKey(code) {
        if (g.story >= 0) {
            if (code === "Space" || code === "Enter" || code === "ArrowUp" || code === "ArrowRight")
                storyTap(-1, -1);
            return;
        }
        if (code === "Space" || code === "ArrowUp" || code === "KeyW")
            jump();
        else if (code === "ArrowDown" || code === "KeyS")
            duck();
    },
    onResize() { if (host)
        layout(); },
    destroy() {
        music.stop();
        g.obstacles = [];
        g.treats = [];
        g.popups = [];
        g.station = null;
        g.train = null;
        g.endTrain = null;
        g.summit = null;
        g.board = -1;
        g.win = -1;
        bgLayer = null;
        host = null;
    },
    drawPreview(c, w, h) {
        const saved = { ctx, bgLayer, viewW, viewH, groundY, runnerX, time: g.time, stumble: g.stumble, floor: g.floor };
        const savedLevel = g.level;
        g.level = 1;
        ctx = c;
        bgLayer = null;
        const p = h / 360;
        c.setTransform(p, 0, 0, p, 0, 0);
        viewW = w / p;
        viewH = 360;
        groundY = 300;
        runnerX = viewW * 0.66;
        g.time = 0.35;
        g.stumble = 0;
        g.floor = 0;
        drawBackground(60);
        drawRails(60);
        drawCookie(runnerX + 70, groundY - 60, 0.4);
        drawCookie(runnerX + 112, groundY - 60, 1.1);
        drawParis(runnerX - 150, groundY, 0.35, 0.5);
        drawRunner(runnerX, groundY - 20, 1.2, "air", false);
        ({ ctx, bgLayer, viewW, viewH, groundY, runnerX } = saved);
        g.time = saved.time;
        g.stumble = saved.stumble;
        g.floor = saved.floor;
        g.level = savedLevel;
    },
};
export default game;
/** Yalnızca otomatik testler için. */
export const debug = {
    g, TUNE, step: (dt) => update(dt), jump: () => jump(), duck: () => duck(), render: () => render(),
    get runnerX() { return runnerX; }, TRAIN_V, ERCIYES, KARADENIZ, LV, END1, altM,
    startLevel: (n) => { resetGame(n); music.start(n - 1); },
    startStory: () => startStory(),
};
