// Dağınık — çocuk önde evi dağıtır, baba arkadan toplayıp doğru sepete atar.
// Görsel dil Metrodan Kaçış ile aynı: yuvarlak uçlu kalın uzuv çizgileri, aynı ten/palet,
// koyu mavi beyaz kenarlı duyuru bandı. Her şey kodla çizilir (art.ts); globalAlpha/shadow/filter yok.
import { view, makeLayer } from "../../core/scale.js";
import * as HUD from "../../core/hud.js";
import { KEYS, getNum, setNum } from "../../core/storage.js";
import { sfx } from "../../core/audio.js";
import { drawDad, drawKid, drawItemLook, drawBasket, paintRoom, groundShadow, dadFace, kidFace, BASKET_W, BASKET_H } from "./art.js";
// ---------- Tanımlar ----------
const CAT_OF = {
    top: "oyuncak", ayi: "oyuncak", araba: "oyuncak", lego: "oyuncak",
    kitap: "canta", defter: "canta", kalem: "canta",
    tisort: "giysi", pantolon: "giysi", kazak: "giysi",
};
const COLORS = {
    top: ["#e74c3c", "#3498db", "#27ae60"],
    ayi: ["#a0673a", "#c98b4e"],
    araba: ["#e67e22", "#c0392b", "#2980b9"],
    lego: ["#e53935", "#1e88e5", "#fdd835", "#43a047"],
    kitap: ["#8e44ad", "#16a085", "#c0392b", "#2c3e50"],
    defter: ["#f39c12", "#3498db", "#e84393"],
    kalem: ["#f1c40f"],
    tisort: ["#e74c3c", "#3498db", "#2ecc71", "#f39c12"],
    pantolon: ["#34495e", "#2e5f9e"],
    kazak: ["#9b59b6", "#16a085", "#d35400"],
};
const ALL = [["top", 1], ["ayi", 1], ["araba", 1], ["lego", 2], ["kitap", 1], ["defter", 1], ["kalem", 1], ["tisort", 1], ["pantolon", 1], ["kazak", 1]];
export const LEVELS = [
    { name: "Salon", dur: 60, i0: 2.0, i1: 1.5, pool: [["top", 1], ["ayi", 1], ["araba", 1]], hint: "Oyuncakları oyuncak sepetine sürükle!" },
    { name: "Çocuk odası", dur: 65, i0: 2.5, i1: 1.9, pool: [["lego", 3], ["top", 1], ["ayi", 1]], hint: "Bir LEGO'yu sepete at, yakındakiler de gelsin!" },
    { name: "Çalışma odası", dur: 70, i0: 1.9, i1: 1.4, pool: [["kitap", 2], ["defter", 2], ["kalem", 2], ["araba", 1]], hint: "Kitap, defter, kalem → okul çantasına!" },
    { name: "Yatak odası", dur: 75, i0: 2.4, i1: 1.8, pool: [["tisort", 2], ["pantolon", 2], ["kazak", 2], ["top", 1]], hint: "Kıyafete çift dokun, katla; sonra giysi sepetine!" },
    { name: "Koridor", dur: 80, i0: 1.8, i1: 1.25, pool: ALL, hint: "Her şey karışık! Doğru sepeti seç." },
    { name: "Misafir geliyor!", dur: 90, i0: 1.5, i1: 0.95, pool: ALL, hint: "Kapı çalmadan evi topla!" },
];
// Puan / mesafe ayarları
const GAP_START = 35;
const CORRECT_PULL = 3; // doğru atış: baba yaklaşır
const SUPER_PULL = 5;
const LEGO_PULL = 1.5;
const WRONG_PUSH = 7; // yanlış sepet: mesafe açılır
const MAX_FLOOR = 16;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DIST = 24;
// ---------- Durum ----------
let ctx;
let host = null;
let layer = null;
let W = 960;
const L = { left: 0, right: 0, hudTop: 0, barY: 0, playTop: 0, floorY: 0, playBottom: 0, floorL: 0, floorR: 0, basketTop: 0 };
let baskets = [];
const s = {
    level: 1, time: 0, left: 60, score: 0, combo: 0, best: 0, gap: GAP_START,
    superT: 0, slowT: 0, spawnT: 0.8, kidThrow: 0, over: false,
    items: [], popups: [],
    banner: "", bannerSub: "", bannerLife: 0,
    pop: { oyuncak: 0, canta: 0, giysi: 0 },
};
let drag = null;
let hover = null;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function vibrate(ms) { try {
    if (navigator.vibrate)
        navigator.vibrate(ms);
}
catch { /* yok say */ } }
export function unlockedLevel() { return clamp(getNum(KEYS.dagitUnlocked, 1), 1, LEVELS.length); }
// ---------- Yerleşim (BASE_H = 540) ----------
// HUD üst ~%11 · ince mesafe çubuğu · oda tüm alt kısmı kaplar; sepetler zeminde, baş parmak hizasında
function layout() {
    W = view.worldW;
    L.left = view.safe.left + 12;
    L.right = W - view.safe.right - 12;
    L.hudTop = view.safe.top;
    L.barY = L.hudTop + 62;
    L.playTop = L.barY + 22;
    L.floorY = L.playTop + (540 - L.playTop) * 0.3;
    const basketBottom = 540 - view.safe.bottom - 12;
    L.basketTop = basketBottom - BASKET_H;
    L.playBottom = L.basketTop - 8;
    L.floorL = L.left + 170;
    L.floorR = L.right - 30;
    // Sepetler babanın sağında, ortalanmış sıra
    const x0 = L.left + 190, x1 = L.right - 10;
    const spacing = Math.min(250, (x1 - x0) / 3);
    const mid = (x0 + x1) / 2;
    const defs = [["oyuncak", "OYUNCAK"], ["canta", "ÇANTA"], ["giysi", "GİYSİ"]];
    baskets = defs.map(([cat, label], i) => ({ cat, label, x: mid + (i - 1) * spacing - BASKET_W / 2, y: L.basketTop, w: BASKET_W, h: BASKET_H }));
    buildLayer();
}
// ---------- Oyun akışı ----------
function reset(level) {
    const lv = LEVELS[level - 1];
    s.level = level;
    s.time = 0;
    s.left = lv.dur;
    s.score = 0;
    s.combo = 0;
    s.best = getNum(KEYS.dagitBest, 0);
    s.gap = GAP_START;
    s.superT = 0;
    s.slowT = 0;
    s.spawnT = 0.8;
    s.kidThrow = 0;
    s.over = false;
    s.items = [];
    s.popups = [];
    drag = null;
    hover = null;
    banner(`Seviye ${level} · ${lv.name}`, lv.hint, 3);
}
function banner(text, sub, life) { s.banner = text; s.bannerSub = sub; s.bannerLife = life; }
function popup(x, y, text, rgb) { s.popups.push({ x, y, text, rgb, life: 1 }); }
function onFloor() { let n = 0; for (const it of s.items)
    if (!it.dead && it.state !== "into")
        n++; return n; }
function step(h) {
    const lv = LEVELS[s.level - 1];
    s.time += h;
    s.left -= h;
    if (s.superT > 0)
        s.superT -= h;
    if (s.slowT > 0)
        s.slowT -= h;
    if (s.bannerLife > 0)
        s.bannerLife -= h;
    if (s.kidThrow > 0)
        s.kidThrow -= h;
    for (const k in s.pop) {
        const c = k;
        if (s.pop[c] > 0)
            s.pop[c] = Math.max(0, s.pop[c] - h);
    }
    // Animasyonlar
    for (const it of s.items) {
        if (it.state === "fly" || it.state === "back" || it.state === "into") {
            it.t = Math.min(1, it.t + h / it.dur);
            const e = it.t;
            it.x = it.fx + (it.tx - it.fx) * e;
            it.y = it.fy + (it.ty - it.fy) * e - Math.sin(Math.PI * e) * it.arc;
            if (it.t >= 1) {
                if (it.state === "into")
                    it.dead = true;
                else {
                    it.state = "floor";
                    it.x = it.tx;
                    it.y = it.ty;
                }
            }
        }
    }
    s.items = s.items.filter((it) => !it.dead);
    for (const p of s.popups) {
        p.life -= h;
        p.y -= 36 * h;
    }
    s.popups = s.popups.filter((p) => p.life > 0);
    // Çocuk eşya fırlatır (zamanlama delta time'a bağlı)
    const prog = clamp(s.time / lv.dur, 0, 1);
    const interval = lv.i0 + (lv.i1 - lv.i0) * prog;
    s.spawnT -= h;
    if (s.spawnT <= 0) {
        if (onFloor() < MAX_FLOOR)
            spawn(lv);
        s.spawnT = interval * rand(0.85, 1.15);
    }
    // Mesafe: çocuk kaçar; yerdeki dağınıklık babayı yavaşlatır
    const n = onFloor();
    const rate = 0.9 + 0.22 * s.level + 0.16 * n + (s.slowT > 0 ? 1.2 : 0) - (s.superT > 0 ? 2 : 0);
    s.gap = clamp(s.gap + rate * h, -1, 101);
    if (s.gap >= 100)
        finish(false, false);
    else if (s.gap <= 0)
        finish(true, true);
    else if (s.left <= 0)
        finish(true, false);
}
function kidPos() {
    return { x: L.floorL + 30 + (clamp(s.gap, 0, 100) / 100) * (L.floorR - L.floorL - 60), y: L.floorY + 40 };
}
function findSpot() {
    let best = { x: rand(L.floorL, L.floorR), y: rand(L.floorY + 34, L.playBottom - 28) };
    for (let tries = 0; tries < 10; tries++) {
        const p = { x: rand(L.floorL, L.floorR), y: rand(L.floorY + 34, L.playBottom - 28) };
        let ok = true;
        for (const it of s.items)
            if (Math.hypot(it.tx - p.x, it.ty - p.y) < 66) {
                ok = false;
                break;
            }
        if (ok)
            return p;
        best = p;
    }
    return best;
}
function makeItem(kind, from, to) {
    const cat = CAT_OF[kind];
    return {
        kind, cat, color: pick(COLORS[kind]), ready: cat !== "giysi", rot: rand(-0.5, 0.5),
        x: from.x, y: from.y, state: "fly", fx: from.x, fy: from.y, tx: to.x, ty: to.y,
        t: 0, dur: 0.55, arc: 90, lastTap: 0, tapX: 0, tapY: 0, dead: false,
    };
}
function spawn(lv) {
    let total = 0;
    for (const [, w] of lv.pool)
        total += w;
    let r = Math.random() * total;
    let kind = lv.pool[0][0];
    for (const [k, w] of lv.pool) {
        if ((r -= w) <= 0) {
            kind = k;
            break;
        }
    }
    const kid = kidPos();
    const hand = { x: kid.x, y: kid.y - 86 };
    const spot = findSpot();
    if (kind === "lego") {
        const count = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
            const to = { x: clamp(spot.x + rand(-45, 45), L.floorL, L.floorR), y: clamp(spot.y + rand(-22, 22), L.floorY + 30, L.playBottom - 22) };
            const it = makeItem("lego", hand, to);
            it.dur = 0.5 + i * 0.06;
            s.items.push(it);
        }
    }
    else {
        s.items.push(makeItem(kind, hand, spot));
    }
    s.kidThrow = 0.3;
}
// ---------- Dokunma: sürükle-bırak + çift dokunuş ----------
function itemAt(x, y) {
    for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        if (it.state !== "floor")
            continue;
        if (Math.abs(x - it.x) < 36 && Math.abs(y - it.y) < 34)
            return it;
    }
    return null;
}
function basketAt(x, y) {
    for (const b of baskets) {
        if (x > b.x - 30 && x < b.x + b.w + 30 && y > b.y - 60 && y < b.y + b.h + 30)
            return b;
    }
    return null;
}
function onPointer(e) {
    if (!host || s.over)
        return;
    const p = host.toWorld(e);
    const lift = 40 / view.scale; // eşya parmağın 40 px üstünde çizilir
    if (e.type === "pointerdown") {
        if (drag)
            return; // ikinci parmak yok sayılır
        const it = itemAt(p.x, p.y);
        if (!it)
            return;
        const now = performance.now();
        if (it.cat === "giysi" && !it.ready && now - it.lastTap < DOUBLE_TAP_MS && Math.hypot(p.x - it.tapX, p.y - it.tapY) < DOUBLE_TAP_DIST) {
            it.ready = true;
            sfx.pop();
            it.lastTap = 0;
            popup(it.x, it.y - 30, "Katlandı!", "124,242,154");
            return;
        }
        it.lastTap = now;
        it.tapX = p.x;
        it.tapY = p.y;
        drag = { item: it, pid: e.pointerId, sx: p.x, sy: p.y, ox: it.x, oy: it.y, moved: false };
    }
    else if (drag && e.pointerId === drag.pid) {
        const it = drag.item;
        if (e.type === "pointermove") {
            if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) {
                drag.moved = true;
                it.state = "drag";
            }
            if (drag.moved) {
                it.x = p.x;
                it.y = p.y - lift;
                hover = basketAt(p.x, p.y) || basketAt(it.x, it.y);
            }
        }
        else { // pointerup / pointercancel
            if (drag.moved)
                drop(it, p.x, p.y, e.type === "pointercancel");
            drag = null;
            hover = null;
        }
    }
}
function drop(it, fx, fy, cancel) {
    const o = drag;
    const b = cancel ? null : (basketAt(fx, fy) || basketAt(it.x, it.y));
    if (!b) {
        // Sepete değil yere bırakıldı
        it.state = "floor";
        it.x = it.tx = clamp(it.x, L.floorL - 100, L.floorR);
        it.y = it.ty = clamp(it.y, L.floorY + 26, L.playBottom - 22);
        return;
    }
    const correct = b.cat === it.cat && it.ready;
    if (correct) {
        s.combo++;
        sfx.good();
        if (s.combo % 5 === 0) {
            s.superT = 6;
            banner("Süper Baba!", `${s.combo} üst üste doğru · 2x puan`, 1.6);
            vibrate(30);
        }
        const mult = s.combo >= 5 ? 2 : 1;
        s.score += 10 * mult;
        s.gap -= s.superT > 0 ? SUPER_PULL : CORRECT_PULL;
        popup(b.x + b.w / 2, b.y - 8, mult > 1 ? "+20 x2" : "+10", "255,207,110");
        sendInto(it, b);
        s.pop[b.cat] = 0.3;
        if (it.kind === "lego") {
            // Mıknatıs: aldığı yerin yakınındaki LEGO parçaları da sepete uçar
            let extra = 0;
            for (const other of s.items) {
                if (other === it || other.kind !== "lego" || other.state !== "floor")
                    continue;
                if (Math.hypot(other.x - o.ox, other.y - o.oy) < 150) {
                    sendInto(other, b);
                    extra++;
                }
            }
            if (extra > 0) {
                s.score += extra * 5 * mult;
                s.gap -= extra * LEGO_PULL;
                popup(b.x + b.w / 2, b.y - 32, `Mıknatıs +${extra * 5 * mult}`, "124,242,154");
            }
        }
    }
    else {
        s.combo = 0;
        sfx.bad();
        s.slowT = 2;
        s.gap += WRONG_PUSH;
        vibrate(40);
        popup(b.x + b.w / 2, b.y - 8, it.cat === "giysi" && !it.ready && b.cat === "giysi" ? "Önce katla! (çift dokun)" : "Yanlış sepet!", "255,138,101");
        // Eşya geri düşer
        it.state = "back";
        it.fx = it.x;
        it.fy = it.y;
        it.tx = o.ox;
        it.ty = o.oy;
        it.t = 0;
        it.dur = 0.35;
        it.arc = 30;
    }
}
function sendInto(it, b) {
    it.state = "into";
    it.fx = it.x;
    it.fy = it.y;
    it.tx = b.x + b.w / 2;
    it.ty = b.y + 18;
    it.t = 0;
    it.dur = 0.3;
    it.arc = 40;
}
function finish(win, caught) {
    s.over = true;
    drag = null;
    hover = null;
    const lv = LEVELS[s.level - 1];
    if (win)
        s.score += caught ? 150 + Math.max(0, Math.round(s.left)) * 5 : 50 * s.level;
    const lvKey = KEYS.dagitLevelBest(s.level);
    const lvBest = getNum(lvKey, 0);
    if (s.score > lvBest)
        setNum(lvKey, s.score);
    let title, detail = `Seviye ${s.level} · ${lv.name} · seviye rekoru ${Math.max(lvBest, s.score)}`;
    let next;
    if (win) {
        if (s.level < LEVELS.length) {
            if (unlockedLevel() < s.level + 1)
                setNum(KEYS.dagitUnlocked, s.level + 1);
            next = { label: "Sonraki Seviye", params: { level: s.level + 1 } };
            title = caught ? "Yakaladın! Ev toplandı" : `Seviye ${s.level} tamamlandı!`;
            detail += ` · Seviye ${s.level + 1} açıldı`;
        }
        else {
            title = "Ev tertemiz, misafirler gelebilir!";
        }
    }
    else {
        title = "Çocuk kaçtı, ev darmadağın!";
    }
    if (host)
        host.gameOver({ score: s.score, title, detail, next });
}
// ---------- Çizim (şekiller art.ts'de) ----------
function buildLayer() {
    const l = makeLayer();
    const c = l.ctx;
    c.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    const hud = c.createLinearGradient(0, 0, 0, L.playTop);
    hud.addColorStop(0, "#1c2233");
    hud.addColorStop(1, "#131826");
    c.fillStyle = hud;
    c.fillRect(0, 0, W, L.playTop);
    paintRoom(c, s.level, W, L.playTop, L.floorY, 540);
    layer = l.canvas;
}
function render() {
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (layer)
        c.drawImage(layer, 0, 0);
    c.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    // Karakterler
    const kid = kidPos();
    drawKid(c, kid.x, kid.y, s.time, s.kidThrow > 0);
    drawDad(c, L.left + 64, 540 - view.safe.bottom - 16, s.slowT > 0 ? s.time * 0.5 : s.time, s.superT > 0, s.slowT > 0);
    // Kaos: yerde eşya arttıkça oda kararır (rgba dolgu, globalAlpha yok)
    const n = onFloor();
    const dark = Math.min(0.5, n * 0.035);
    if (dark > 0) {
        c.fillStyle = `rgba(12,8,24,${dark.toFixed(3)})`;
        c.fillRect(0, L.playTop, W, 540 - L.playTop);
    }
    // Yerdeki eşyalar (gölgeli), sepete girenler sepetin arkasında kalır
    for (const it of s.items)
        if (it.state === "floor") {
            groundShadow(c, it.x, it.y + 20, 22, 6, 0.2);
            drawItemLook(c, it, it.x, it.y);
        }
    for (const it of s.items)
        if (it.state === "into")
            drawItemLook(c, it, it.x, it.y, 1 - it.t * 0.4);
    // Sepetler (üzerine gelince büyür ve parlar, doğru atışta zıplar)
    for (const b of baskets) {
        const isHover = hover === b && drag !== null;
        const pop = s.pop[b.cat];
        const k = (isHover ? 1.08 : 1) + (pop > 0 ? Math.sin((pop / 0.3) * Math.PI) * 0.1 : 0);
        const glow = isHover ? (drag.item.cat === b.cat ? "rgba(124,242,154,0.45)" : "rgba(255,207,110,0.4)") : null;
        drawBasket(c, b.cat, b.label, b.x + b.w / 2, b.y + b.h, k, glow);
    }
    // Havadaki / geri düşen eşyalar ve sürüklenen (parmağın üstünde, biraz büyük)
    for (const it of s.items)
        if (it.state === "fly" || it.state === "back")
            drawItemLook(c, it, it.x, it.y);
    if (drag && drag.item.state === "drag") {
        const it = drag.item;
        groundShadow(c, it.x, it.y + 40 / view.scale + 6, 20, 6, 0.18);
        drawItemLook(c, it, it.x, it.y, 1.15);
    }
    // Uçan yazılar
    c.textAlign = "center";
    c.textBaseline = "middle";
    HUD.font(c, 18, "900");
    for (const p of s.popups) {
        const a = Math.min(1, p.life * 2).toFixed(2);
        c.strokeStyle = `rgba(43,34,51,${a})`;
        c.lineWidth = 4;
        c.lineJoin = "round";
        c.strokeText(p.text, p.x, p.y);
        c.fillStyle = `rgba(${p.rgb},${a})`;
        c.fillText(p.text, p.x, p.y);
    }
    drawHud();
}
function drawHud() {
    const c = ctx;
    const top = L.hudTop + 8;
    const mult = s.combo >= 5 ? " (2x)" : "";
    HUD.drawScore(c, L.left, top, s.score, `Rekor ${Math.max(s.best, s.score)}  ·  Kombo ${s.combo}${mult}`);
    // Orta: seviye + süre
    const lv = LEVELS[s.level - 1];
    c.textAlign = "center";
    c.textBaseline = "top";
    HUD.font(c, 13, "800");
    c.fillStyle = HUD.PALET.soft;
    c.fillText(`Seviye ${s.level} · ${lv.name}`, W / 2, top);
    const sec = Math.max(0, Math.ceil(s.left));
    HUD.font(c, 24, "900");
    c.fillStyle = sec <= 10 ? HUD.PALET.orange : HUD.PALET.text;
    c.fillText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`, W / 2, top + 17);
    // Sağ: dağınıklık göstergesi (duraklat düğmesinin solunda)
    const btn = 116 / view.scale; // duraklat + ses düğmeleri
    const mw = Math.min(130, W * 0.16);
    const mx = W - view.safe.right - btn - mw - 10;
    const chaos = Math.min(1, onFloor() / MAX_FLOOR);
    HUD.drawBar(c, mx, top + 6, mw, 12, chaos, HUD.dangerColor(chaos));
    HUD.font(c, 12, "800");
    c.textAlign = "right";
    c.textBaseline = "top";
    c.fillStyle = chaos > 0.7 ? "#ff6b5b" : "#e6e9f2";
    c.fillText("Dağınıklık", mx + mw, top + 22);
    // İnce mesafe çubuğu: baba (sol) ↔ çocuk
    const y = L.barY, x0 = L.left + 26, x1 = W - view.safe.right - btn - 24;
    const v = clamp(s.gap, 0, 100) / 100;
    HUD.drawBar(c, x0, y, x1 - x0, 14, v, HUD.dangerColor(v));
    dadFace(c, x0 - 12, y + 7);
    kidFace(c, x0 + (x1 - x0) * v, y + 7);
    c.fillStyle = "#e6e9f2";
    c.fillRect(x1 + 6, y - 2, 3, 18); // kaçış çizgisi
    // Duyuru bandı (Metrodan Kaçış ile aynı stil)
    if (s.bannerLife > 0) {
        const bw = Math.min(420, W - 80), bh = 58;
        const bx = (W - bw) / 2, by = L.playTop + 12;
        c.fillStyle = HUD.PALET.blue;
        HUD.rrect(c, bx, by, bw, bh, 12);
        c.fill();
        c.strokeStyle = "#fff";
        c.lineWidth = 2.5;
        c.stroke();
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "#fff";
        HUD.fitText(c, s.banner, bw - 24, 22, "900");
        c.fillText(s.banner, W / 2, by + 21);
        c.fillStyle = "#cfe0ff";
        HUD.fitText(c, s.bannerSub, bw - 24, 13, "700");
        c.fillText(s.bannerSub, W / 2, by + 43);
    }
}
// ---------- Kabuk bağlantısı ----------
const game = {
    id: "dagit-topla",
    title: "Dağınık",
    subtitle: "Çocuk dağıtır, baba toplar: doğru sepete at!",
    bestKey: KEYS.dagitBest,
    start(c) {
        host = c;
        ctx = c.ctx;
        const lvl = clamp(Math.floor(c.params.level || unlockedLevel()), 1, LEVELS.length);
        reset(lvl);
        layout();
    },
    update(dt) {
        // Sabit adımlar: düşük FPS'te oyun kolaylaşmaz / zorlaşmaz
        let rest = Math.min(dt, 0.25);
        while (rest > 1e-6 && !s.over) {
            const h = Math.min(1 / 60, rest);
            step(h);
            rest -= h;
        }
    },
    render() { render(); },
    onPointer,
    onResize() { if (host)
        layout(); },
    destroy() {
        s.items = [];
        s.popups = [];
        drag = null;
        hover = null;
        layer = null;
        host = null;
        s.over = true;
    },
    drawPreview(c, w, h) {
        const p = h / 300;
        c.setTransform(p, 0, 0, p, 0, 0);
        const ww = w / p;
        paintRoom(c, 1, ww, 0, 95, 300);
        const fake = (kind, color, ready = true) => ({ kind, color, ready, rot: -0.3 });
        drawKid(c, ww * 0.74, 150, 0.3, true);
        groundShadow(c, ww * 0.44, 214, 20, 5);
        drawItemLook(c, fake("top", "#e63946"), ww * 0.44, 196);
        groundShadow(c, ww * 0.58, 244, 20, 5);
        drawItemLook(c, fake("lego", "#3a86ff"), ww * 0.58, 230);
        groundShadow(c, ww * 0.88, 222, 20, 5);
        drawItemLook(c, fake("kitap", "#8e44ad"), ww * 0.88, 204);
        drawItemLook(c, fake("tisort", "#f39c12", false), ww * 0.6, 112);
        drawDad(c, ww * 0.16, 290, 0.6, false, false);
        drawBasket(c, "oyuncak", "OYUNCAK", ww * 0.46, 296, 0.62, null);
        drawBasket(c, "canta", "ÇANTA", ww * 0.66, 296, 0.62, null);
        drawBasket(c, "giysi", "GİYSİ", ww * 0.86, 296, 0.62, null);
    },
};
export default game;
/** Yalnızca otomatik testler için (adres ?test ile açılınca kabuk pencereye bağlar). */
export const debug = { s, L, get baskets() { return baskets; }, finish };
