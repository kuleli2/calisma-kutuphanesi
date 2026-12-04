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
    const title = g.crash ? "Trene çarptın!" : "Paris seni yakaladı!";
    music.stop();
    if (g.score <= getBest())
        sfx.sad();
    if (host)
        host.gameOver({ score: g.score, title, detail: "Son geçilen durak: " + g.lastStation });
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
function hatRengi(hat) {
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
    darkScore: 700, // bu skordan sonra tünelde ara sıra ampul patlar, kısa süre karanlık olur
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
};
function resetGame() {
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
    g.lastStation = DURAKLAR[0].ad;
    setBanner(DURAKLAR[0].ad + "'dan hareket", "Sonraki durak: " + DURAKLAR[1].ad, hatRengi(DURAKLAR[0].hat), 2.4);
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
function difficulty() { return Math.min(1, g.score / TUNE.dScore); }
function rand(a, b) { return a + Math.random() * (b - a); }
function canAct() {
    return state === "PLAYING" && g.caught < 0 && performance.now() - g.startedAt >= 150; // "Başla" dokunuşu zıplatmasın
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
        if (was < 1.9 && g.dark >= 1.9)
            sfx.lightsOn();
        if (g.dark > 2.4)
            g.dark = -1;
    }
    else if (g.score >= TUNE.darkScore && !g.station && !g.train && !outdoorAt(runnerX) && !outdoorAt(viewW)) {
        g.darkNext -= dt;
        if (g.darkNext <= 0) {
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
            sfx.roll();
            g.throwNext = rand(TUNE.pot0 - TUNE.pot1 * d, TUNE.pot0 - TUNE.pot1 * d + 4);
        }
    }
    else if (g.score >= TUNE.potScore && !g.train) {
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
    if (!g.train && !g.station && g.distance >= g.nextTrainAt) {
        if (g.nextStationAt - g.distance < 2600)
            g.nextTrainAt = g.nextStationAt + STATION_LEN + 1500;
        else
            spawnTrain(d);
    }
    const quiet = g.station !== null || g.train !== null ||
        g.distance > g.nextStationAt - 900 || g.distance > g.nextTrainAt - 900;
    // Engel üretimi (peronda yalnızca yaya çıkar)
    g.nextObstacle -= dx;
    if (g.nextObstacle <= 0) {
        const st = g.station;
        if (st && !g.train) {
            if (st.x < viewW + 40 && st.x + st.len > viewW + 300 && Math.random() < 0.55)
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
            if (o.kind === 9) {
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
    // İstasyon geçişi
    const st = g.station;
    if (st) {
        st.x -= dx;
        if (!st.passed && st.x + st.len < runnerX) {
            st.passed = true;
            const durak = DURAKLAR[st.idx];
            g.lastStation = durak.ad;
            g.bonus += 25;
            if (TUNE.station > 0)
                g.gap = Math.min(GAP_MAX, g.gap + TUNE.station);
            addPopup(runnerX, footY - 90, "+25 " + durak.ad, "#7cf29a");
            sfx.chime();
            haptic.station();
            let next = st.idx + g.stationDir;
            let sub = "";
            if (next < 0 || next >= DURAKLAR.length) {
                g.stationDir = -g.stationDir;
                next = st.idx + g.stationDir;
                sub = "Hat sonu! Geri dönüyoruz";
            }
            g.stationIdx = next;
            setBanner(sub || "Sonraki durak", DURAKLAR[next].ad, hatRengi(DURAKLAR[next].hat), 2.2);
        }
        if (st.x + st.len < -80) {
            g.station = null;
            g.nextStationAt = g.distance + STATION_EVERY;
            // Bazı duraklar arası açık havadan geçer (M1'in Batıkent tarafı ve M3 gerçekten yer üstünde)
            const key = Math.min(st.idx, g.stationIdx);
            if (key >= 16 || key % 3 === 1)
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
            life: 0.4, max: 0.4, size: 3 + Math.random() * 3, color: "rgba(210,200,180,0.55)", kind: 0, grav: 0 });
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
    o.vx = rand(45, 85);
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
    const durak = DURAKLAR[idx];
    g.station = { x: viewW + 20, len: STATION_LEN, idx, passed: false };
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
    g.train = { x, len, cars, rode: false, color: hatRengi(DURAKLAR[g.stationIdx].hat) };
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
    const ad = ADS[i % ADS.length];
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
function drawTrain(tr) {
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
            if (i % 2 === 1) {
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
    ctx.fillStyle = "rgba(220, 210, 190, 0.45)";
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
    const danger = dangerLevel();
    font(12, "800");
    ctx.textAlign = "right";
    ctx.fillStyle = danger > 0.7 ? "#ff6b5b" : "#e6e9f2";
    ctx.fillText("Paris", mx + mw, my + mh + 4);
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    rrect(mx, my, mw, mh, 6);
    ctx.fill();
    ctx.fillStyle = danger > 0.7 ? "#ff4b3a" : danger > 0.45 ? "#ffb347" : "#7cf29a";
    rrect(mx, my, Math.max(mh, mw * danger), mh, 6);
    ctx.fill();
    // Durak bilgisi
    const st = g.station;
    const text = st && !st.passed ? "İstasyon: " + DURAKLAR[st.idx].ad : "Sonraki: " + DURAKLAR[g.stationIdx].ad;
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
        const t1 = "TREN GELİYOR!";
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
        fitText("Zamanında zıpla, çatısına çık!", w1 + 40, 14, "800");
        ctx.fillText("Zamanında zıpla, çatısına çık!", wx, wy + 34);
    }
    // İlk saniyelerde ipucu
    if (g.time < 4.5) {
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
    drawBackground(g.bgOff);
    if (g.outdoor)
        drawOutdoor(g.outdoor, g.bgOff);
    drawRails(g.bgOff);
    if (g.station)
        drawStation(g.station);
    for (const o of g.obstacles)
        if (o.x < viewW + 80)
            drawObstacle(o);
    if (g.train)
        drawTrain(g.train);
    for (const c of g.treats)
        if (c.x < viewW + 30)
            drawCookie(c.x, c.y, c.spin);
    const pMode = caught >= 0.45 ? 2 : g.throwT >= 0 ? 1 : 0;
    drawParis(pcx, groundY, g.time, dangerLevel(), pMode);
    if (caught >= 0.45) {
        // Paris adamı başının üstünde tutuyor: bacaklar çırpınıyor
        const pcy = groundY - 98 - Math.abs(Math.sin(g.time * 14)) * 4;
        ctx.save();
        ctx.translate(pcx - 32, pcy - 96);
        ctx.rotate(Math.PI / 2 + Math.sin(g.time * 16) * 0.07);
        hideBag = true;
        drawRunnerBody(0, 0, g.time * 28, "run", 1);
        hideBag = false;
        ctx.restore();
        if (caught > 0.6)
            speech(pcx + 70, pcy - 150, "Yakaladım!");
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
    else {
        drawRunner(runnerX, groundY - g.runY, g.phase, runnerPose(), g.stumble > 0);
        if (g.stumble > 0)
            drawDizzy(runnerX + 2, groundY - g.runY - (runnerPose() === "slide" ? 40 : 76));
    }
    if (g.bag)
        drawBag(g.bag.x, g.bag.y, g.bag.rot);
    drawParts();
    drawSpeedLines();
    drawDark();
    ctx.restore();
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
    if (state === "PLAYING" && danger > 0.55) {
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
}
// ---------- Kabuk bağlantısı ----------
// Dokunuş: basınca zıplar; parmak aşağı kaydırılırsa eğilir (havadaysa hızla iner).
const swipe = { id: -1, x: 0, y: 0, done: false };
const game = {
    id: "cerez-kacisi",
    title: "Metrodan Kaçış",
    subtitle: "Zıpla, eğil, trenin üstüne çık: Paris'ten kaç!",
    bestKey: KEYS.cerezBest,
    start(c) {
        host = c;
        ctx = c.ctx;
        state = "PLAYING";
        bestCache = -1;
        swipe.id = -1;
        layout();
        resetGame();
        music.start();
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
        bgLayer = null;
        host = null;
    },
    drawPreview(c, w, h) {
        const saved = { ctx, bgLayer, viewW, viewH, groundY, runnerX, time: g.time, stumble: g.stumble, floor: g.floor };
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
    },
};
export default game;
/** Yalnızca otomatik testler için. */
export const debug = {
    g, TUNE, step: (dt) => update(dt), jump: () => jump(), duck: () => duck(), render: () => render(),
    get runnerX() { return runnerX; }, TRAIN_V,
};
