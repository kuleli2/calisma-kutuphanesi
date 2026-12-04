// Dağınık — çocuk önde evi dağıtır, baba arkadan toplayıp doğru sepete atar.
// Görsel dil Metrodan Kaçış ile aynı: yuvarlak uçlu kalın uzuv çizgileri, aynı ten/palet,
// koyu mavi beyaz kenarlı duyuru bandı. Her şey kodla çizilir; globalAlpha/shadow/filter yok.
import { view, makeLayer } from "../../core/scale.js";
import * as HUD from "../../core/hud.js";
import { KEYS, getNum, setNum } from "../../core/storage.js";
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
// HUD üst ~%11 · ince mesafe çubuğu 16 birim · oyun alanı orta · sepetler alt ~%23
function layout() {
    W = view.worldW;
    L.left = view.safe.left + 12;
    L.right = W - view.safe.right - 12;
    L.hudTop = view.safe.top;
    L.barY = L.hudTop + 62;
    L.playTop = L.barY + 22;
    L.basketTop = 540 - view.safe.bottom - 128;
    L.playBottom = L.basketTop - 6;
    L.floorY = L.playTop + (L.playBottom - L.playTop) * 0.36;
    L.floorL = L.left + 170;
    L.floorR = L.right - 30;
    const gap = 16;
    const bw = Math.min(260, (L.right - L.left - gap * 2) / 3);
    const total = bw * 3 + gap * 2;
    const x0 = (L.left + L.right - total) / 2;
    const defs = [["oyuncak", "OYUNCAK"], ["canta", "ÇANTA"], ["giysi", "GİYSİ"]];
    baskets = defs.map(([cat, label], i) => ({ cat, label, x: x0 + i * (bw + gap), y: L.basketTop + 4, w: bw, h: 540 - view.safe.bottom - 8 - L.basketTop - 4 }));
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
    return { x: L.floorL + 30 + (clamp(s.gap, 0, 100) / 100) * (L.floorR - L.floorL - 60), y: L.floorY + 34 };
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
    const hand = { x: kid.x, y: kid.y - 62 * CHAR_K };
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
        if (Math.abs(x - it.x) < 40 && Math.abs(y - it.y) < 38)
            return it;
    }
    return null;
}
function basketAt(x, y) {
    for (const b of baskets) {
        if (x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 40 && y < b.y + b.h + 20)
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
    it.ty = b.y + b.h * 0.62;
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
// ---------- Çizim: karakterler ----------
function drawDad(c, x, foot, t, hero) {
    c.save();
    c.translate(x, foot);
    c.scale(CHAR_K, CHAR_K);
    drawDadRaw(c, 0, 0, t, hero);
    c.restore();
}
function drawDadRaw(c, x, foot, t, hero) {
    const sw = Math.sin(t * 7);
    const hipX = x, hipY = foot - 54;
    const shX = x + 14, shY = foot - 102;
    c.lineCap = "round";
    if (hero) { // Süper Baba pelerini
        c.fillStyle = "#d63031";
        c.beginPath();
        c.moveTo(shX - 4, shY - 2);
        c.lineTo(x - 40 - sw * 6, foot - 50);
        c.lineTo(x - 18, foot - 44);
        c.closePath();
        c.fill();
    }
    // Bacaklar
    for (const k of [-1, 1]) {
        const a = sw * 0.45 * k;
        const kx = hipX + Math.sin(a) * 26, ky = hipY + Math.cos(a) * 26;
        const fx = kx + Math.sin(a - 0.3) * 26, fy = Math.min(foot, ky + 26);
        c.strokeStyle = k < 0 ? "#22303f" : "#2c3e50";
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(hipX, hipY);
        c.lineTo(kx, ky);
        c.lineTo(fx, fy);
        c.stroke();
        c.fillStyle = "#111";
        HUD.rrect(c, fx - 4, fy - 4, 14, 6, 2);
        c.fill();
    }
    // Arka kol
    c.strokeStyle = "#4a6796";
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(shX, shY + 4);
    c.lineTo(shX - 6 - sw * 6, shY + 26);
    c.stroke();
    // Eğik sırt (gövde)
    c.strokeStyle = "#5b7bb0";
    c.lineWidth = 24;
    c.beginPath();
    c.moveTo(hipX, hipY + 4);
    c.quadraticCurveTo(x - 6, foot - 84, shX, shY);
    c.stroke();
    // Baş (öne eğik)
    const hx = x + 26, hy = foot - 114;
    c.fillStyle = HUD.PALET.skin;
    c.beginPath();
    c.arc(hx, hy, 12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#7f8c8d";
    c.beginPath();
    c.arc(hx - 1, hy - 3, 12, Math.PI * 1.05, Math.PI * 1.95);
    c.fill();
    c.fillStyle = "#3b2a1e";
    c.fillRect(hx + 3, hy + 4, 9, 3); // bıyık
    c.fillStyle = "#222";
    c.beginPath();
    c.arc(hx + 7, hy - 1, 1.6, 0, Math.PI * 2);
    c.fill();
    // Ön kol + elindeki sepet
    const ex = shX + 14, ey = shY + 22, hx2 = shX + 30, hy2 = shY + 28;
    c.strokeStyle = "#5b7bb0";
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(shX, shY + 4);
    c.lineTo(ex, ey);
    c.stroke();
    c.strokeStyle = HUD.PALET.skin;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(ex, ey);
    c.lineTo(hx2, hy2);
    c.stroke();
    drawSmallBasket(c, hx2 + 2, hy2 + 4);
}
function drawSmallBasket(c, x, y) {
    c.strokeStyle = "#8b5a2b";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y + 6, 12, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    c.fillStyle = "#c68a4c";
    c.beginPath();
    c.moveTo(x - 16, y + 4);
    c.lineTo(x + 16, y + 4);
    c.lineTo(x + 12, y + 24);
    c.lineTo(x - 12, y + 24);
    c.closePath();
    c.fill();
    c.strokeStyle = "#8b5a2b";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x - 14, y + 11);
    c.lineTo(x + 14, y + 11);
    c.moveTo(x - 13, y + 18);
    c.lineTo(x + 13, y + 18);
    c.stroke();
}
function drawKid(c, x, foot, t, throwing) {
    c.save();
    c.translate(x, foot);
    c.scale(CHAR_K, CHAR_K);
    drawKidRaw(c, 0, 0, t, throwing);
    c.restore();
}
function drawKidRaw(c, x, foot, t, throwing) {
    const bounce = Math.abs(Math.sin(t * 11)) * 7;
    const f = foot - bounce;
    const sw = Math.sin(t * 11);
    c.lineCap = "round";
    // Bacaklar
    c.strokeStyle = HUD.PALET.skin;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x - 3, f - 24);
    c.lineTo(x - 3 - sw * 7, f - 2);
    c.stroke();
    c.beginPath();
    c.moveTo(x + 3, f - 24);
    c.lineTo(x + 3 + sw * 7, f - 2);
    c.stroke();
    c.fillStyle = "#e74c3c";
    c.beginPath();
    c.ellipse(x - 3 - sw * 7, f - 1, 5, 3, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(x + 3 + sw * 7, f - 1, 5, 3, 0, 0, Math.PI * 2);
    c.fill();
    // Şort + tişört
    c.fillStyle = "#2f6fd6";
    HUD.rrect(c, x - 8, f - 30, 16, 9, 3);
    c.fill();
    c.fillStyle = "#ffcc33";
    HUD.rrect(c, x - 9, f - 50, 18, 22, 6);
    c.fill();
    c.fillStyle = "#e67e22";
    c.fillRect(x - 9, f - 41, 18, 3);
    // Kollar
    c.strokeStyle = HUD.PALET.skin;
    c.lineWidth = 4.5;
    if (throwing) {
        c.beginPath();
        c.moveTo(x - 7, f - 46);
        c.lineTo(x - 14, f - 64);
        c.stroke();
        c.beginPath();
        c.moveTo(x + 7, f - 46);
        c.lineTo(x + 14, f - 64);
        c.stroke();
    }
    else {
        c.beginPath();
        c.moveTo(x - 7, f - 46);
        c.lineTo(x - 13 + sw * 5, f - 32);
        c.stroke();
        c.beginPath();
        c.moveTo(x + 7, f - 46);
        c.lineTo(x + 13 - sw * 5, f - 32);
        c.stroke();
    }
    // Baş + diken saçlar + gülümseme
    c.fillStyle = HUD.PALET.skin;
    c.beginPath();
    c.arc(x, f - 60, 10, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#6b3d1e";
    c.beginPath();
    c.moveTo(x - 10, f - 62);
    c.lineTo(x - 8, f - 74);
    c.lineTo(x - 3, f - 68);
    c.lineTo(x + 1, f - 77);
    c.lineTo(x + 4, f - 68);
    c.lineTo(x + 9, f - 74);
    c.lineTo(x + 10, f - 62);
    c.closePath();
    c.fill();
    c.fillStyle = "#222";
    c.beginPath();
    c.arc(x - 4, f - 61, 1.5, 0, Math.PI * 2);
    c.arc(x + 4, f - 61, 1.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#7a2d1a";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, f - 57, 4, 0.2, Math.PI - 0.2);
    c.stroke();
}
// ---------- Çizim: eşyalar ----------
const ITEM_K = 1.3, CHAR_K = 1.25;
function drawItem(c, it, x, y) {
    c.save();
    c.translate(x, y);
    c.scale(ITEM_K, ITEM_K);
    drawItemRaw(c, it, 0, 0);
    c.restore();
}
function drawItemRaw(c, it, x, y) {
    c.lineCap = "round";
    c.lineJoin = "round";
    switch (it.kind) {
        case "top": {
            c.fillStyle = it.color;
            c.beginPath();
            c.arc(x, y, 16, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#fff";
            c.fillRect(x - 16, y - 3, 32, 6);
            c.strokeStyle = "#2c2c2c";
            c.lineWidth = 2;
            c.beginPath();
            c.arc(x, y, 16, 0, Math.PI * 2);
            c.stroke();
            break;
        }
        case "ayi": {
            c.fillStyle = it.color;
            c.beginPath();
            c.ellipse(x, y + 7, 14, 15, 0, 0, Math.PI * 2);
            c.fill();
            c.beginPath();
            c.arc(x - 9, y - 18, 5, 0, Math.PI * 2);
            c.arc(x + 9, y - 18, 5, 0, Math.PI * 2);
            c.fill();
            c.beginPath();
            c.arc(x, y - 10, 11, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#e8c9a0";
            c.beginPath();
            c.ellipse(x, y - 6, 5, 4, 0, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#222";
            c.beginPath();
            c.arc(x - 4, y - 12, 1.6, 0, Math.PI * 2);
            c.arc(x + 4, y - 12, 1.6, 0, Math.PI * 2);
            c.arc(x, y - 7, 1.6, 0, Math.PI * 2);
            c.fill();
            break;
        }
        case "araba": {
            c.fillStyle = it.color;
            HUD.rrect(c, x - 21, y - 6, 42, 14, 5);
            c.fill();
            HUD.rrect(c, x - 11, y - 16, 22, 12, 4);
            c.fill();
            c.fillStyle = "#aee3ff";
            c.fillRect(x - 7, y - 13, 14, 6);
            c.fillStyle = "#222";
            c.beginPath();
            c.arc(x - 12, y + 9, 5.5, 0, Math.PI * 2);
            c.arc(x + 12, y + 9, 5.5, 0, Math.PI * 2);
            c.fill();
            break;
        }
        case "lego": {
            c.fillStyle = it.color;
            HUD.rrect(c, x - 16, y - 8, 32, 18, 3);
            c.fill();
            c.fillRect(x - 12, y - 13, 8, 6);
            c.fillRect(x + 4, y - 13, 8, 6);
            c.strokeStyle = "#1a1a1a";
            c.lineWidth = 1.5;
            HUD.rrect(c, x - 16, y - 8, 32, 18, 3);
            c.stroke();
            break;
        }
        case "kitap": {
            c.fillStyle = "#fdfaf0";
            HUD.rrect(c, x - 15, y - 12, 34, 26, 3);
            c.fill();
            c.fillStyle = it.color;
            HUD.rrect(c, x - 18, y - 14, 34, 26, 3);
            c.fill();
            c.fillStyle = "#1a1a1a";
            c.fillRect(x - 18, y - 14, 6, 26);
            c.fillStyle = "#ffcf6e";
            c.fillRect(x - 6, y - 6, 16, 3);
            break;
        }
        case "defter": {
            c.fillStyle = it.color;
            HUD.rrect(c, x - 14, y - 17, 28, 34, 3);
            c.fill();
            c.fillStyle = "#fff";
            c.fillRect(x - 9, y - 8, 18, 18);
            c.strokeStyle = "#9bb5d6";
            c.lineWidth = 1;
            c.beginPath();
            for (let i = 0; i < 4; i++) {
                c.moveTo(x - 7, y - 4 + i * 4);
                c.lineTo(x + 7, y - 4 + i * 4);
            }
            c.stroke();
            c.fillStyle = "#555";
            for (let i = 0; i < 5; i++) {
                c.beginPath();
                c.arc(x - 10 + i * 5, y - 17, 2, 0, Math.PI * 2);
                c.fill();
            }
            break;
        }
        case "kalem": {
            c.save();
            c.translate(x, y);
            c.rotate(it.rot);
            c.fillStyle = "#f1c40f";
            c.fillRect(-18, -4, 30, 8);
            c.fillStyle = "#e84393";
            c.fillRect(-23, -4, 5, 8);
            c.fillStyle = "#e8c9a0";
            c.beginPath();
            c.moveTo(12, -4);
            c.lineTo(22, 0);
            c.lineTo(12, 4);
            c.closePath();
            c.fill();
            c.fillStyle = "#333";
            c.beginPath();
            c.moveTo(19, -1.3);
            c.lineTo(22, 0);
            c.lineTo(19, 1.3);
            c.closePath();
            c.fill();
            c.restore();
            break;
        }
        default: drawCloth(c, it, x, y);
    }
}
function drawCloth(c, it, x, y) {
    if (!it.ready) {
        // Üst üste dürülüp bırakılmış: buruşuk yığın + "2x" çift dokunuş rozeti
        c.fillStyle = it.color;
        c.beginPath();
        c.arc(x - 9, y + 3, 11, 0, Math.PI * 2);
        c.arc(x + 8, y + 4, 12, 0, Math.PI * 2);
        c.arc(x, y - 7, 11, 0, Math.PI * 2);
        c.arc(x + 14, y - 5, 7, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "rgba(0,0,0,0.3)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x - 12, y - 2);
        c.quadraticCurveTo(x - 4, y + 4, x + 2, y - 4);
        c.moveTo(x - 2, y + 9);
        c.quadraticCurveTo(x + 6, y + 2, x + 14, y + 8);
        c.stroke();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(x + 18, y - 16, 9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#1d3f80";
        HUD.font(c, 10, "900");
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("2x", x + 18, y - 15.5);
        return;
    }
    // Katlanmış, düzgün
    c.fillStyle = it.color;
    if (it.kind === "tisort") {
        c.beginPath();
        c.moveTo(x - 10, y - 13);
        c.lineTo(x - 20, y - 6);
        c.lineTo(x - 16, y + 1);
        c.lineTo(x - 12, y - 2);
        c.lineTo(x - 12, y + 14);
        c.lineTo(x + 12, y + 14);
        c.lineTo(x + 12, y - 2);
        c.lineTo(x + 16, y + 1);
        c.lineTo(x + 20, y - 6);
        c.lineTo(x + 10, y - 13);
        c.closePath();
        c.fill();
        c.fillStyle = "rgba(255,255,255,0.5)";
        c.beginPath();
        c.arc(x, y - 13, 4, 0, Math.PI);
        c.fill();
    }
    else if (it.kind === "pantolon") {
        HUD.rrect(c, x - 13, y - 14, 26, 28, 3);
        c.fill();
        c.strokeStyle = "rgba(255,255,255,0.35)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x, y - 8);
        c.lineTo(x, y + 14);
        c.stroke();
        c.fillStyle = "rgba(0,0,0,0.25)";
        c.fillRect(x - 13, y - 14, 26, 4);
    }
    else {
        HUD.rrect(c, x - 16, y - 12, 32, 24, 4);
        c.fill();
        c.strokeStyle = "rgba(0,0,0,0.25)";
        c.lineWidth = 1.5;
        c.beginPath();
        for (let i = 0; i < 5; i++) {
            c.moveTo(x - 12 + i * 6, y + 6);
            c.lineTo(x - 12 + i * 6, y + 12);
        }
        c.stroke();
    }
    c.fillStyle = "#27ae60";
    c.beginPath();
    c.arc(x + 17, y - 14, 7, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x + 14, y - 14);
    c.lineTo(x + 16.5, y - 11.5);
    c.lineTo(x + 20, y - 17);
    c.stroke();
}
// ---------- Çizim: oda (offscreen, bir kez) ----------
const ROOM = [
    { wall: "#e8d9c0", floor: "#b07b4f", line: "#946640" }, // Salon
    { wall: "#cfe6f5", floor: "#d7a7b8", line: "#c391a3" }, // Çocuk odası
    { wall: "#d9e4d0", floor: "#8c6239", line: "#6f4c2b" }, // Çalışma odası
    { wall: "#efd6e0", floor: "#a8794f", line: "#8a6240" }, // Yatak odası
    { wall: "#e5e0d5", floor: "#cfc6b4", line: "#b3a991" }, // Koridor
    { wall: "#f0dcc0", floor: "#b8875a", line: "#99704a" }, // Misafir
];
function paintRoom(c, level, w, top, floorY, bottom) {
    const r = ROOM[level - 1];
    c.fillStyle = r.wall;
    c.fillRect(0, top, w, floorY - top);
    c.fillStyle = "rgba(0,0,0,0.08)";
    c.fillRect(0, floorY - 8, w, 8); // süpürgelik
    c.fillStyle = r.floor;
    c.fillRect(0, floorY, w, bottom - floorY);
    c.strokeStyle = r.line;
    c.lineWidth = 2;
    c.beginPath();
    if (level === 5) {
        for (let x = 0; x < w; x += 48) {
            c.moveTo(x, floorY);
            c.lineTo(x, bottom);
        }
        for (let y = floorY + 40; y < bottom; y += 40) {
            c.moveTo(0, y);
            c.lineTo(w, y);
        }
    }
    else
        for (let y = floorY + 26; y < bottom; y += 26) {
            c.moveTo(0, y);
            c.lineTo(w, y);
        }
    c.stroke();
    const fh = floorY - top;
    const base = floorY;
    c.lineCap = "round";
    if (level === 1) {
        // Pencere + kanepe + televizyon
        c.fillStyle = "#9fd3f0";
        c.fillRect(w * 0.55, top + fh * 0.12, 120, fh * 0.55);
        c.fillStyle = "#c0392b";
        c.fillRect(w * 0.55 - 14, top + fh * 0.08, 18, fh * 0.66);
        c.fillRect(w * 0.55 + 116, top + fh * 0.08, 18, fh * 0.66);
        c.fillStyle = "#5a7bb5";
        HUD.rrect(c, w * 0.22, base - 58, 170, 50, 12);
        c.fill();
        HUD.rrect(c, w * 0.22 - 10, base - 40, 190, 36, 10);
        c.fill();
        c.fillStyle = "#2c3e50";
        c.fillRect(w * 0.8, base - 70, 90, 54);
        c.fillStyle = "#6c5a46";
        c.fillRect(w * 0.8 - 10, base - 16, 110, 12);
    }
    else if (level === 2) {
        // Yıldızlar + raf + küçük yatak
        c.fillStyle = "#ffd85e";
        for (let i = 0; i < 9; i++) {
            const sx = (i * 137) % w, sy = top + 12 + ((i * 53) % Math.max(20, fh * 0.45));
            c.beginPath();
            c.arc(sx, sy, 4, 0, Math.PI * 2);
            c.fill();
        }
        c.fillStyle = "#9b6b43";
        c.fillRect(w * 0.3, top + fh * 0.35, 140, 8);
        for (let i = 0; i < 5; i++) {
            c.fillStyle = ["#e53935", "#1e88e5", "#fdd835", "#43a047", "#8e44ad"][i];
            c.fillRect(w * 0.3 + 10 + i * 26, top + fh * 0.35 - 18, 18, 18);
        }
        c.fillStyle = "#e67e22";
        HUD.rrect(c, w * 0.7, base - 44, 150, 40, 8);
        c.fill();
        c.fillStyle = "#fff";
        HUD.rrect(c, w * 0.7 + 8, base - 56, 46, 20, 8);
        c.fill();
    }
    else if (level === 3) {
        // Kitaplık + masa + lamba
        c.fillStyle = "#7b5434";
        c.fillRect(w * 0.25, top + 8, 110, fh - 14);
        for (let row = 0; row < 3; row++)
            for (let i = 0; i < 8; i++) {
                c.fillStyle = ["#c0392b", "#2980b9", "#27ae60", "#f39c12", "#8e44ad"][(row + i) % 5];
                c.fillRect(w * 0.25 + 8 + i * 12, top + 16 + row * (fh - 20) / 3, 9, (fh - 20) / 3 - 10);
            }
        c.fillStyle = "#6f4c2b";
        c.fillRect(w * 0.62, base - 48, 170, 10);
        c.fillRect(w * 0.62 + 8, base - 40, 8, 40);
        c.fillRect(w * 0.62 + 154, base - 40, 8, 40);
        c.strokeStyle = "#2c3e50";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(w * 0.62 + 140, base - 48);
        c.lineTo(w * 0.62 + 130, base - 80);
        c.lineTo(w * 0.62 + 150, base - 92);
        c.stroke();
        c.fillStyle = "#f1c40f";
        c.beginPath();
        c.moveTo(w * 0.62 + 140, base - 100);
        c.lineTo(w * 0.62 + 162, base - 88);
        c.lineTo(w * 0.62 + 146, base - 80);
        c.closePath();
        c.fill();
    }
    else if (level === 4) {
        // Yatak + gardırop
        c.fillStyle = "#8e6e53";
        c.fillRect(w * 0.3, base - 60, 14, 56);
        c.fillStyle = "#fff";
        HUD.rrect(c, w * 0.3 + 10, base - 40, 200, 30, 6);
        c.fill();
        c.fillStyle = "#6c8ebf";
        HUD.rrect(c, w * 0.3 + 60, base - 44, 150, 34, 6);
        c.fill();
        c.fillStyle = "#a47551";
        c.fillRect(w * 0.75, top + 10, 110, fh - 10);
        c.fillStyle = "#8a6240";
        c.fillRect(w * 0.75 + 54, top + 10, 2, fh - 10);
        c.fillStyle = "#f1c40f";
        c.fillRect(w * 0.75 + 44, top + fh * 0.5, 4, 14);
        c.fillRect(w * 0.75 + 62, top + fh * 0.5, 4, 14);
    }
    else {
        // Koridor: kapılar, askılık; finalde ön kapı + saat + "Misafir geliyor!"
        for (let i = 0; i < 3; i++) {
            const dx = w * (0.25 + i * 0.25);
            c.fillStyle = "#b08356";
            c.fillRect(dx, top + 6, 70, fh - 6);
            c.fillStyle = "#f1c40f";
            c.beginPath();
            c.arc(dx + 58, top + fh * 0.6, 4, 0, Math.PI * 2);
            c.fill();
        }
        c.strokeStyle = "#5d4037";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(w * 0.12, top + 20);
        c.lineTo(w * 0.12 + 60, top + 20);
        c.stroke();
        if (level === 6) {
            const dx = w * 0.75;
            c.fillStyle = "#1d3f80";
            HUD.rrect(c, dx - 30, top + 4, 130, 26, 8);
            c.fill();
            c.fillStyle = "#fff";
            HUD.font(c, 13, "900");
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillText("Misafir geliyor!", dx + 35, top + 17.5);
            c.fillStyle = "#fff";
            c.beginPath();
            c.arc(w * 0.12 + 30, top + fh * 0.55, 16, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = "#2c3e50";
            c.lineWidth = 2;
            c.stroke();
            c.beginPath();
            c.moveTo(w * 0.12 + 30, top + fh * 0.55);
            c.lineTo(w * 0.12 + 30, top + fh * 0.55 - 11);
            c.moveTo(w * 0.12 + 30, top + fh * 0.55);
            c.lineTo(w * 0.12 + 38, top + fh * 0.55 + 3);
            c.stroke();
        }
    }
}
function paintBasket(c, b) {
    c.fillStyle = "#1b2030";
    HUD.rrect(c, b.x, b.y, b.w, b.h, 14);
    c.fill();
    c.strokeStyle = "#2f3852";
    c.lineWidth = 2;
    c.stroke();
    const cx = b.x + b.w / 2, top = b.y + 30, bh = b.h - 38;
    const bw = Math.min(b.w - 30, 150);
    if (b.cat === "oyuncak") {
        c.fillStyle = "#c68a4c";
        c.beginPath();
        c.moveTo(cx - bw / 2, top);
        c.lineTo(cx + bw / 2, top);
        c.lineTo(cx + bw / 2 - 12, top + bh);
        c.lineTo(cx - bw / 2 + 12, top + bh);
        c.closePath();
        c.fill();
        c.strokeStyle = "#8b5a2b";
        c.lineWidth = 2;
        c.beginPath();
        for (let y = top + 12; y < top + bh; y += 12) {
            c.moveTo(cx - bw / 2 + 6, y);
            c.lineTo(cx + bw / 2 - 6, y);
        }
        c.stroke();
    }
    else if (b.cat === "canta") {
        c.fillStyle = "#2f8fe0";
        HUD.rrect(c, cx - bw / 2 + 10, top, bw - 20, bh, 14);
        c.fill();
        c.fillStyle = "#1f6fb5";
        HUD.rrect(c, cx - bw / 2 + 24, top + bh * 0.45, bw - 48, bh * 0.4, 8);
        c.fill();
        c.fillStyle = "#ffcf6e";
        c.fillRect(cx - 3, top + bh * 0.55, 6, 8);
    }
    else {
        c.fillStyle = "#e8eef5";
        HUD.rrect(c, cx - bw / 2, top, bw, bh, 10);
        c.fill();
        c.fillStyle = "#9bb5d6";
        for (let i = 0; i < 6; i++) {
            c.beginPath();
            c.arc(cx - bw / 2 + 16 + i * ((bw - 32) / 5), top + bh * 0.5, 4, 0, Math.PI * 2);
            c.fill();
        }
    }
    // Üstte ikon + etiket
    c.fillStyle = "#ffffff";
    HUD.font(c, 15, "900");
    c.textAlign = "left";
    c.textBaseline = "middle";
    const label = b.label;
    const tw = c.measureText(label).width;
    const ix = cx - (tw + 26) / 2;
    drawIcon(c, b.cat, ix + 9, b.y + 16);
    c.fillText(label, ix + 24, b.y + 16.5);
}
function drawIcon(c, cat, x, y) {
    if (cat === "oyuncak") {
        c.fillStyle = "#e74c3c";
        c.beginPath();
        c.arc(x, y, 8, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#fff";
        c.fillRect(x - 8, y - 1.5, 16, 3);
    }
    else if (cat === "canta") {
        c.fillStyle = "#2f8fe0";
        HUD.rrect(c, x - 7, y - 7, 14, 15, 4);
        c.fill();
        c.strokeStyle = "#2f8fe0";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y - 7, 4, Math.PI, 0);
        c.stroke();
    }
    else {
        c.fillStyle = "#3498db";
        c.beginPath();
        c.moveTo(x - 4, y - 7);
        c.lineTo(x - 9, y - 3);
        c.lineTo(x - 6, y + 1);
        c.lineTo(x - 5, y);
        c.lineTo(x - 5, y + 8);
        c.lineTo(x + 5, y + 8);
        c.lineTo(x + 5, y);
        c.lineTo(x + 6, y + 1);
        c.lineTo(x + 9, y - 3);
        c.lineTo(x + 4, y - 7);
        c.closePath();
        c.fill();
    }
}
function buildLayer() {
    const l = makeLayer();
    const c = l.ctx;
    c.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    c.fillStyle = HUD.PALET.bg;
    c.fillRect(0, 0, W, 540);
    c.fillStyle = "#141824";
    c.fillRect(0, 0, W, L.playTop);
    paintRoom(c, s.level, W, L.playTop, L.floorY, L.playBottom);
    c.fillStyle = "#11141c";
    c.fillRect(0, L.playBottom, W, 540 - L.playBottom);
    for (const b of baskets)
        paintBasket(c, b);
    layer = l.canvas;
}
// ---------- Ana çizim ----------
function render() {
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (layer)
        c.drawImage(layer, 0, 0);
    c.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    // Karakterler
    const kid = kidPos();
    drawKid(c, kid.x, kid.y, s.time, s.kidThrow > 0);
    const dadX = L.left + 70;
    drawDad(c, dadX, L.playBottom - 6, s.slowT > 0 ? s.time * 0.5 : s.time, s.superT > 0);
    // Kaos: yerde eşya arttıkça oda kararır (rgba dolgu, globalAlpha yok)
    const n = onFloor();
    const dark = Math.min(0.5, n * 0.035);
    if (dark > 0) {
        c.fillStyle = `rgba(8,6,20,${dark.toFixed(3)})`;
        c.fillRect(0, L.playTop, W, L.playBottom - L.playTop);
    }
    // Eşyalar (sürüklenen en üstte)
    for (const it of s.items)
        if (it.state !== "drag")
            drawItem(c, it, it.x, it.y);
    // Sepet vurgusu
    if (hover && drag) {
        c.strokeStyle = hover.cat === drag.item.cat ? HUD.PALET.green : HUD.PALET.gold;
        c.lineWidth = 4;
        HUD.rrect(c, hover.x, hover.y, hover.w, hover.h, 14);
        c.stroke();
    }
    if (drag && drag.item.state === "drag")
        drawItem(c, drag.item, drag.item.x, drag.item.y);
    // Uçan yazılar
    c.textAlign = "center";
    c.textBaseline = "middle";
    HUD.font(c, 17, "900");
    for (const p of s.popups) {
        c.fillStyle = `rgba(${p.rgb},${Math.min(1, p.life * 2).toFixed(2)})`;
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
    const btn = 62 / view.scale;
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
    c.fillStyle = "#5b7bb0";
    c.beginPath();
    c.arc(x0 - 12, y + 7, 9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = HUD.PALET.skin;
    c.beginPath();
    c.arc(x0 - 12, y + 5, 5, 0, Math.PI * 2);
    c.fill();
    const kx = x0 + (x1 - x0) * v;
    c.fillStyle = "#ffcc33";
    c.beginPath();
    c.arc(kx, y + 7, 8, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#1a1a1a";
    c.fillRect(x1 + 6, y - 2, 3, 18); // eşik (kaçış çizgisi)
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
        const p = h / 220;
        c.setTransform(p, 0, 0, p, 0, 0);
        const ww = w / p;
        paintRoom(c, 1, ww, 0, 80, 220);
        const fake = (kind, color, ready = true) => ({ ...makeItem(kind, { x: 0, y: 0 }, { x: 0, y: 0 }), color, ready });
        drawDad(c, ww * 0.2, 205, 0.6, false);
        drawKid(c, ww * 0.72, 150, 0.3, true);
        drawItem(c, fake("top", "#e74c3c"), ww * 0.42, 180);
        drawItem(c, fake("lego", "#1e88e5"), ww * 0.55, 195);
        drawItem(c, fake("kitap", "#8e44ad"), ww * 0.86, 190);
        drawItem(c, fake("tisort", "#f39c12", false), ww * 0.66, 120);
    },
};
export default game;
/** Yalnızca otomatik testler için (adres ?test ile açılınca kabuk pencereye bağlar). */
export const debug = { s, L, get baskets() { return baskets; }, finish };
