// Metrodan Kaçış — MiniGame kontratına sarılmış oyun.
// İlk sürüm metrodan-kacis/src/main.ts idi. Sonradan eklenenler: tek zıplama + eğilme (aşağı kaydır),
// tavandan sarkan engeller, karşıdan gelen yayalar, karşıdan gelen metro treni (çatısına çıkılır),
// istasyonlarda reklam afişleri ve yolcular, çizgi film tarzı koşucu ve Paris.
import { view, makeLayer } from "../../core/scale.js";
import * as H from "../../core/hud.js";
import { KEYS, getNum } from "../../core/storage.js";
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
    const title = win ? (lv === 3 ? "Karadeniz'e vardın, kazandın!" : "Erciyes'in zirvesindesin!")
        : g.crash ? ["", "Trene çarptın!", "Ratraka çarptın!", "Çay kamyonuna çarptın!"][lv]
            : CHASER[lv] + " seni yakaladı!";
    const detail = win ? (lv === 3 ? "Hamsi Reis balıkçı ağına düştü. Sahil bonusu +1000" : "Çemen Paşa yokuştan kayıp gitti. Zirve bonusu +1000")
        : lv === 2 ? "Son geçilen yer: " + g.lastStation + " · " + fmtM(altM()) + " m"
            : lv === 3 ? "Son geçilen yer: " + g.lastStation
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
const CHASER = ["", "Paris", "Çemen Paşa", "Hamsi Reis"];
/** Dünyanın eğimi: 2. bölüm yokuş yukarı, 3. bölüm denize doğru yokuş aşağı (radyan) */
function slopeA() { return g.level === 2 ? 0.1 : g.level === 3 ? -0.07 : 0; }
function stops() { return g.level === 2 ? ERCIYES : g.level === 3 ? KARADENIZ : DURAKLAR; }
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
    if (g.level === 2)
        return "#e8433a";
    if (g.level === 3)
        return "#2e9e5b";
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
    lv1Bonus: 500, summitBonus: 1000,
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
    if (lvl === 2)
        setBanner("2. Bölüm · Erciyes Dağı", "Çemen Paşa peşinde: zirveye koş!", "#e8433a", 3);
    else if (lvl === 3)
        setBanner("3. Bölüm · Karadeniz", "Hamsi Reis peşinde: denize koş!", "#2e9e5b", 3);
    else
        setBanner(L[0].ad + "'dan hareket", "Sonraki durak: " + L[1].ad, hatRengi(L[0].hat), 2.4);
    g.bonus = keepScore;
    g.cookies = keepCookies;
    g.score = keepScore;
    g.lvStart = keepScore;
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
function prog() { return g.score - g.lvStart + (g.level === 2 ? TUNE.lv2Head : g.level === 3 ? TUNE.lv3Head : 0); }
function difficulty() { return Math.min(1, prog() / TUNE.dScore); }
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
            // Paris öne atılır, yakalar, başının üstüne kaldırır; çanta düşer, çerezler saçılır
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
        if (g.dark > 2.4)
            g.dark = -1;
    }
    else if (prog() >= TUNE.darkScore && !g.station && !g.train && !g.endTrain && !g.summit && g.distance < g.summitAt - 1500
        && (g.level >= 2 || (!outdoorAt(runnerX) && !outdoorAt(viewW)))) {
        g.darkNext -= dt;
        if (g.darkNext <= 0 && g.level === 3) {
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
    const pressure = TUNE.p0 + TUNE.p1 * d;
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
            if (g.level === 3) {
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
            else if (g.level === 3) {
                if (next >= L.length) {
                    g.stationIdx = -1;
                    setBanner("Son düzlük!", "Karadeniz sahili", "#2e9e5b", 2.6);
                }
                else {
                    g.stationIdx = next;
                    setBanner("Sonraki · " + L[next].hat, L[next].ad, "#2e9e5b", 2.2);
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
// ---------- Bölüm sonları ----------
const DOOR_X = 135; // ön vagonun ilk kapısının ortası (trenin burnundan)
const BOARD_GAP = 112; // binişte Paris'in durduğu mesafe: trenin burnunun önü
function startBoard() {
    g.board = 0;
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
    g.slide = 0;
    g.slideQ = false;
    g.stumble = 0;
    g.dark = -1;
    g.throwT = -1;
    g.obstacles = [];
    g.bonus += TUNE.summitBonus;
    g.score = Math.floor(g.distance / 30) + g.bonus;
    addPopup(runnerX, groundY - 130, (g.level === 3 ? "Sahil! +" : "Zirve! +") + TUNE.summitBonus, "#7cf29a");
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
    const celebrate = (t > 0.3 && t < 1.3) || (g.slip >= LEAP_T + 1.2 && t < 5.6);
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
    if (t >= 6.2)
        endGame();
}
const LEAP_T = 1.1;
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
function makeLow(x) {
    // h: alt kenarın raydan yüksekliği (ayakta çarpılır, kayarak altından geçilir)
    g.lowSeen++;
    if (g.lowSeen <= 2)
        g.duckHint = 2.2;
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
    if (g.level === 3)
        o.vx = rand(40, 75); // sepetli çay toplayıcı teyze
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
    if (g.level === 2)
        setBanner(durak.ad, "İstasyon · " + durak.hat, "#e8433a", 2.6);
    else if (g.level === 3)
        setBanner(durak.ad, "İstasyon · " + durak.hat, "#2e9e5b", 2.6);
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
    if (g.level === 3)
        sfx.truck();
    else if (g.level === 2)
        sfx.engine();
    else
        sfx.horn();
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
    const list = g.level === 3 ? ADS3 : g.level === 2 ? ADS2 : ADS;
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
// ---------- Koşucu (sırtında laptop çantalı adam) ----------
const SKIN = "#f1c27d", SHIRT = "#1fa38a", PANTS = "#24324f", PANTS_B = "#1c2740";
function legPts(x, hipY, footY, swing) {
    const len = (footY - hipY) / 2;
    const kx = x + Math.sin(swing * 0.8) * len, ky = hipY + Math.cos(swing * 0.8) * len;
    const fx = kx + Math.sin(swing * 0.8 - 0.5 - Math.max(0, -swing) * 0.6) * len;
    const fy = Math.min(footY, ky + Math.cos(swing * 0.8 - 0.5) * len);
    return [[x, hipY], [kx, ky], [fx, fy]];
}
function drawLeg(x, hipY, footY, swing, color) {
    const p = legPts(x, hipY, footY, swing);
    limbO(p, 6.5, color);
    const [fx, fy] = p[2];
    ell(fx + 3, fy - 1.5, 6, 3.4);
    fillOut("#e74c3c", 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(fx - 2.5, fy + 0.2, 11, 1.6);
}
function drawArm(x, y, swing, sleeve) {
    const len = 11;
    const ex = x + Math.sin(swing) * len, ey = y + Math.cos(swing) * len;
    const hx = ex + Math.sin(swing + 1.2) * len, hy = ey + Math.cos(swing + 1.2) * len;
    limbO([[x, y], [ex, ey], [hx, hy]], 4.5, SKIN);
    limbO([[x, y], [x + (ex - x) * 0.6, y + (ey - y) * 0.6]], 5.5, sleeve);
    circ(hx, hy, 3);
    fillOut(SKIN, 1.8);
}
let hideBag = false;
function drawRunnerBody(x, footY, phase, pose, danger) {
    const hipY = footY - 30, shY = footY - 53, headY = footY - 63;
    const s = pose === "run" ? Math.sin(phase) : 0;
    const legB = pose === "run" ? -s : pose === "air" ? -0.6 : 0.5;
    const legF = pose === "run" ? s : pose === "air" ? 0.9 : -0.15;
    const armB = pose === "run" ? s * 0.9 : pose === "air" ? -1.3 : -2.6;
    const armF = pose === "run" ? -s * 0.9 : pose === "air" ? 1.7 : 0.9;
    drawLeg(x, hipY, footY, legB, PANTS_B);
    drawArm(x - 1, shY + 4, armB, "#178a74");
    // LAPTOP ÇANTASI (sırtta)
    const bx = x - 27, by = shY - 3, bw = 20, bh = 31;
    if (!hideBag) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx + 5, by + 1);
        ctx.quadraticCurveTo(bx + 10, by - 7, bx + 15, by + 1);
        ctx.stroke();
        ctx.strokeStyle = "#3d4452";
        ctx.lineWidth = 2;
        ctx.stroke();
        rrect(bx, by, bw, bh, 4);
        fillOut("#2b2f38", 2.5);
        rrect(bx, by, bw, 12, 4);
        fillOut("#3d4452", 2);
        ctx.fillStyle = "#f39c12";
        ctx.fillRect(bx + 7.5, by + 9, 5, 5);
        ctx.strokeStyle = "#5b6475";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx + 3.5, by + 17, bw - 7, 10);
        ctx.fillStyle = "#7f8aa0";
        ctx.fillRect(bx + 6, by + 20, bw - 12, 1.5); // laptop
    }
    // Gövde
    rrect(x - 4, hipY - 4, 15, 8, 3);
    fillOut(PANTS, 2);
    rrect(x - 9, shY - 1, 19, hipY - shY + 2, 6);
    fillOut(SHIRT, 2.5);
    ctx.fillStyle = "#2bc0a3";
    ctx.fillRect(x - 5, shY + 3, 3, hipY - shY - 6); // ışık
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(x + 1, shY - 1);
    ctx.lineTo(x + 6, shY + 5);
    ctx.lineTo(x + 9, shY - 1);
    ctx.closePath();
    ctx.fill(); // yaka
    if (g.level === 2) { // rüzgârda dalgalanan atkı
        const fl = Math.sin(g.time * 14) * 3;
        rrect(x - 7, shY - 3, 18, 6, 3);
        fillOut("#ffd23a", 1.8);
        ctx.beginPath();
        ctx.moveTo(x - 6, shY);
        ctx.quadraticCurveTo(x - 16, shY - 2 + fl, x - 26, shY + 2 - fl);
        ctx.lineTo(x - 25, shY + 7 - fl);
        ctx.quadraticCurveTo(x - 15, shY + 4 + fl, x - 5, shY + 4);
        ctx.closePath();
        fillOut("#ffd23a", 1.8);
    }
    // Omuz askısı
    if (!hideBag) {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 4.5;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(bx + bw - 3, by + 3);
        ctx.lineTo(x + 9, hipY - 2);
        ctx.stroke();
        ctx.strokeStyle = "#f39c12";
        ctx.lineWidth = 1.4;
        ctx.stroke();
    }
    ctx.lineCap = "round";
    drawLeg(x, hipY, footY, legF, PANTS);
    drawRunnerHead(x + 2, headY, danger, Math.abs(s) * 0.8, false);
    drawArm(x + 2, shY + 4, armF, SHIRT);
}
function drawRunnerHead(hx, headY, danger, open, sweat) {
    circ(hx - 5, headY + 2, 3);
    fillOut(SKIN, 1.8); // kulak
    circ(hx, headY, 9.5);
    fillOut(SKIN, 2.5);
    // saç (arkaya taranmış, rüzgârda)
    ctx.beginPath();
    ctx.moveTo(hx - 9.5, headY + 2);
    ctx.quadraticCurveTo(hx - 12, headY - 10, hx - 2, headY - 11);
    ctx.quadraticCurveTo(hx + 7, headY - 13, hx + 10, headY - 4);
    ctx.quadraticCurveTo(hx + 4, headY - 7, hx - 1, headY - 5);
    ctx.quadraticCurveTo(hx - 4, headY - 2, hx - 5, headY + 3);
    ctx.closePath();
    fillOut("#3b2a1e", 2);
    if (g.level === 2) {
        // kırmızı ponponlu bere
        ctx.beginPath();
        ctx.moveTo(hx - 10.5, headY - 1);
        ctx.quadraticCurveTo(hx - 11, headY - 15, hx, headY - 15);
        ctx.quadraticCurveTo(hx + 10, headY - 15, hx + 10.5, headY - 4);
        ctx.closePath();
        fillOut("#e8433a", 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(hx - 10, headY - 5, 20, 4);
        circ(hx - 6, headY - 16, 4);
        fillOut("#ffffff", 1.6);
        // soğukta nefes buharı
        const bt = (g.time * 1.6) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - bt)})`;
        circ(hx + 14 + bt * 14, headY + 6 - bt * 6, 2.5 + bt * 4);
        ctx.fill();
    }
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx - 11, headY - 6);
    ctx.lineTo(hx - 16, headY - 7);
    ctx.moveTo(hx - 10, headY - 2);
    ctx.lineTo(hx - 15, headY - 1);
    ctx.stroke(); // hız çizgileri
    // göz (tehlikede geriye, Paris'e bakar)
    const look = danger > 0.6 ? -1.2 : 0.8;
    ell(hx + 5, headY - 0.5, 2.8, 3.3);
    fillOut("#fff", 1.4);
    ctx.fillStyle = OUT;
    circ(hx + 5 + look, headY, 1.5);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hx + 2.5, headY - 5);
    ctx.lineTo(hx + 8, headY - 4.5 - (danger > 0.6 ? 1.5 : 0));
    ctx.stroke(); // kaş
    // burun + nefes nefese ağız
    ctx.beginPath();
    ctx.moveTo(hx + 9.5, headY + 0.5);
    ctx.lineTo(hx + 11, headY + 3);
    ctx.lineTo(hx + 9, headY + 3.4);
    ctx.stroke();
    ell(hx + 6.5, headY + 6, 2.2, 1.6 + open);
    fillOut("#7a1f16", 1.2);
    // ter damlası
    if (danger > 0.45 || sweat) {
        const ty = headY - 6 + ((g.time * 30) % 10);
        ctx.beginPath();
        ctx.moveTo(hx - 8, ty - 4);
        ctx.quadraticCurveTo(hx - 11, ty + 1, hx - 8, ty + 2);
        ctx.quadraticCurveTo(hx - 5, ty + 1, hx - 8, ty - 4);
        fillOut("#8fd3ff", 1.2);
    }
}
/** Eğilip kayma: ayaklar önde, gövde geriye yatık, çanta arkada yerde sürünür. Baş en fazla ~40 birim yükselir. */
function drawRunnerSlide(x, footY, danger) {
    const hipX = x - 6, hipY = footY - 9;
    const shX = x - 24, shY = footY - 25;
    // toz bulutu
    ctx.fillStyle = g.level === 2 ? "rgba(255,255,255,0.9)" : "rgba(220, 210, 190, 0.45)";
    for (let i = 0; i < 4; i++) {
        const t = (g.time * 5 + i / 4) % 1;
        circ(x - 50 - t * 40, footY - 3 - t * 10, 2 + t * 5);
        ctx.fill();
    }
    // çanta: arkada yerde sürükleniyor
    const bx = x - 64, by = footY - 14;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(bx + 24, by + 3);
    ctx.lineTo(shX + 4, shY + 4);
    ctx.stroke();
    ctx.strokeStyle = "#f39c12";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    rrect(bx, by, 28, 14, 3);
    fillOut("#2b2f38", 2.5);
    rrect(bx + 16, by, 12, 14, 3);
    fillOut("#3d4452", 2);
    ctx.fillStyle = "#f39c12";
    ctx.fillRect(bx + 14, by + 4.5, 5, 5);
    if (Math.floor(g.time * 14) % 2 === 0) {
        ctx.strokeStyle = "#ffe15a";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(bx + 2, footY);
        ctx.lineTo(bx - 7, footY - 5);
        ctx.moveTo(bx + 6, footY);
        ctx.lineTo(bx - 3, footY - 8);
        ctx.stroke();
    }
    // arka kol yere dayalı
    limbO([[shX + 2, shY + 3], [shX - 6, shY + 12], [shX - 10, footY - 3]], 4.5, SKIN);
    limbO([[shX + 2, shY + 3], [shX - 3, shY + 8]], 5.5, "#178a74");
    // arka bacak (bükük)
    limbO([[hipX, hipY], [x + 8, footY - 20], [x + 16, footY - 6]], 6.5, PANTS_B);
    ell(x + 19, footY - 6, 6, 3.4, -0.3);
    fillOut("#e74c3c", 2);
    // gövde
    limbO([[hipX, hipY], [shX, shY]], 15, SHIRT);
    ctx.strokeStyle = "#2bc0a3";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hipX - 3, hipY - 5);
    ctx.lineTo(shX + 1, shY - 3);
    ctx.stroke();
    // ön bacak (dümdüz ileri)
    limbO([[hipX, hipY], [x + 10, footY - 7], [x + 24, footY - 5]], 6.5, PANTS);
    ell(x + 27, footY - 6, 6.5, 3.6, -0.2);
    fillOut("#e74c3c", 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + 21, footY - 3.6, 11, 1.6);
    // baş
    drawRunnerHead(shX - 5, shY - 9, danger, 1.6, true);
    // ön kol: dengede, öne uzanmış
    limbO([[shX + 3, shY + 2], [shX + 12, shY - 3], [shX + 21, shY - 8]], 4.5, SKIN);
    limbO([[shX + 3, shY + 2], [shX + 9, shY - 1]], 5.5, SHIRT);
    circ(shX + 21, shY - 8, 3);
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
    if (mode === 2)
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
    if (mode === 2)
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
    if (g.level === 3)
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
    if (mode === 2)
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
    if (g.bannerLife > 0) {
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
        const on = Math.floor(g.time * 8) % 2 === 0;
        if (tr.x > viewW - 20) {
            ctx.fillStyle = on ? "rgba(255, 240, 150, 0.6)" : "rgba(255, 240, 150, 0.22)";
            circ(viewW - safe.right - 4, groundY - 30, on ? 34 : 24);
            ctx.fill();
            ctx.fillStyle = "#fff7c2";
            circ(viewW - safe.right - 4, groundY - 30, 8);
            ctx.fill();
        }
        // Koşucunun önünde, sağ tarafta (koşucunun üstünü kapatmasın)
        const wy = groundY - 175;
        font(24, "900");
        const t1 = g.level === 3 ? "KAMYON GELİYOR!" : g.level === 2 ? "RATRAK GELİYOR!" : "TREN GELİYOR!";
        const w1 = ctx.measureText(t1).width + 30;
        const wx = Math.min(viewW - safe.right - w1 / 2 - 10, Math.max(runnerX + 60 + w1 / 2, (runnerX + viewW) / 2 + 30));
        ctx.fillStyle = on ? "#d8423a" : "#a82e27";
        rrect(wx - w1 / 2, wy - 20, w1, 40, 10);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.fillText(t1, wx, wy + 1);
        font(14, "800");
        ctx.fillStyle = "#ffcf6e";
        const t2 = g.level === 3 ? "Zamanında zıpla, çuvalların üstüne çık!" : g.level === 2 ? "Zamanında zıpla, üstüne çık!" : "Zamanında zıpla, çatısına çık!";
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
/** Yere düşen laptop çantası */
function drawBag(x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    rrect(-15, -10, 30, 20, 4);
    fillOut("#2b2f38", 2.5);
    rrect(-15, -10, 30, 8, 4);
    fillOut("#3d4452", 2);
    ctx.fillStyle = "#f39c12";
    ctx.fillRect(-3, -5, 6, 5);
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
    return Math.max(0, 0.92 * f * (Math.sin(t * 60) > 0 ? 1 : 0.5)); // titreyerek geri yanar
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
    const e2 = g.level === 2, e3 = g.level === 3;
    if (e3) {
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
        if (e3)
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
    if (e3 && g.win >= 0 && g.slip >= 0) {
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
        speech(pcx + 92, groundY - 205, e3 ? "Deniz! Deniz!" : "Pöf... pöf...");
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
            speech(pcx + 70, pcy - 150, e3 ? "Uy da, yakaladum!" : e2 ? "Yakaladım gari!" : "Yakaladım!");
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
    if (!e2 && !e3)
        drawDark();
    ctx.restore();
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
    if (state === "PLAYING")
        drawHUD();
    // Tehlike: kenarlarda kırmızı parıltı
    const danger = dangerLevel();
    if (state === "PLAYING" && danger > 0.55 && g.board < 0 && g.win < 0) {
        // kalp atışı gibi nabız: soldan (Paris'in tarafından) kırmızı gölge
        const beat = Math.pow(Math.max(0, Math.sin(g.time * (6 + danger * 4))), 6);
        const a = (danger - 0.55) * (0.5 + beat * 0.9);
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
        ctx.globalAlpha = Math.min(1, g.fade * 1.4);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        // giden bölümün sonunda: sıradaki bölümün adı; yeni bölümün başında: onun adı
        const to = g.board >= 0 ? 2 : g.level === 2 && g.win >= 0 ? 3 : g.level;
        const top = g.board >= 0 ? "Metroya bindin, Paris peronda kaldı!"
            : g.level === 2 && g.win >= 0 ? "Yamaç paraşütüyle Karadeniz'e uçuyorsun!"
                : to === 3 ? "Rize · Karadeniz" : "Kayseri · Erciyes Dağı";
        const sub = to === 3 ? "Çay bahçelerinden denize koş — Hamsi Reis peşinde!" : "Yokuş yukarı zirveye koş — Çemen Paşa peşinde!";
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
}
// ---------- Kabuk bağlantısı ----------
// Dokunuş: basınca zıplar; parmak aşağı kaydırılırsa eğilir (havadaysa hızla iner).
const swipe = { id: -1, x: 0, y: 0, done: false };
const game = {
    id: "cerez-kacisi",
    title: "Metrodan Kaçış",
    subtitle: "Ankara metrosu, Erciyes Dağı, Karadeniz: kaç!",
    bestKey: KEYS.cerezBest,
    start(c) {
        host = c;
        ctx = c.ctx;
        state = "PLAYING";
        bestCache = -1;
        swipe.id = -1;
        layout();
        const lvl = c.params.bolum === 3 ? 3 : c.params.bolum === 2 ? 2 : 1;
        resetGame(lvl);
        music.start(lvl - 1);
    },
    update(dt) {
        // Eski oyundaki gibi kare süresi en fazla 0.05 sn
        if (state === "PLAYING")
            update(Math.min(0.05, dt));
    },
    render() { render(); },
    onPointer(e) {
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
    get runnerX() { return runnerX; }, TRAIN_V, ERCIYES, KARADENIZ, END1, altM,
    startLevel: (n) => { resetGame(n); music.start(n - 1); },
};
