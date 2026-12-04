// Dağınık — çizimler. Çizgi film stili: dolgu + koyu dış hat (Paris ile aynı mantık),
// yere düşen yumuşak gölgeler (rgba elips), gradyanlar yalnızca offscreen odada.
// shadowBlur / filter / globalAlpha kullanılmaz.
import * as HUD from "../../core/hud.js";
const OUT = "#2b2233"; // ortak dış hat rengi
const SKIN = "#f4c58f";
const SKIN_D = "#d99a62";
// ---------- Yardımcılar ----------
const shadeCache = new Map();
export function shade(hex, amt) {
    const key = hex + amt;
    const hit = shadeCache.get(key);
    if (hit)
        return hit;
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round(r + (t - r) * p);
    g = Math.round(g + (t - g) * p);
    b = Math.round(b + (t - b) * p);
    const out = `rgb(${r},${g},${b})`;
    shadeCache.set(key, out);
    return out;
}
function srand(seed) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function fillOut(c, fill, w = 2.5) {
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = OUT;
    c.lineWidth = w;
    c.lineJoin = "round";
    c.stroke();
}
function limb(c, pts, w, color) {
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2)
        c.lineTo(pts[i], pts[i + 1]);
    c.strokeStyle = OUT;
    c.lineWidth = w + 4.5;
    c.stroke();
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
}
function circle(c, x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
}
function ellipse(c, x, y, rx, ry, rot = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}
export function groundShadow(c, x, y, rx, ry, a = 0.22) {
    c.fillStyle = `rgba(30,15,10,${a})`;
    ellipse(c, x, y, rx, ry);
    c.fill();
}
// ---------- Baba ----------
// (x, foot) ayak hizası; yaklaşık 150 birim boy. Sırtı hafif eğik, elinde küçük sepet.
export function drawDad(c, x, foot, t, hero, tired) {
    c.save();
    c.translate(x, foot);
    const sw = Math.sin(t * 7);
    const bob = Math.abs(Math.cos(t * 7)) * 3;
    groundShadow(c, 4, 0, 38, 7);
    c.translate(0, -bob);
    const SHIRT = "#e07a5f";
    if (hero) { // Süper Baba pelerini
        c.beginPath();
        c.moveTo(12, -120);
        c.quadraticCurveTo(-30, -100, -46 - sw * 8, -62);
        c.lineTo(-18, -66);
        c.quadraticCurveTo(-6, -92, 26, -114);
        c.closePath();
        fillOut(c, "#d63031");
    }
    // Bacaklar (arka koyu, ön açık)
    for (const k of [-1, 1]) {
        const a = sw * 0.5 * k;
        const hx = 2, hy = -60;
        const kx = hx + Math.sin(a) * 30, ky = hy + Math.cos(a) * 30;
        const fx = kx + Math.sin(a - 0.35) * 28, fy = Math.min(-4, ky + 28);
        limb(c, [hx, hy, kx, ky, fx, fy], 11, k < 0 ? "#2f4a73" : "#3b5b8c");
        HUD.rrect(c, fx - 6, fy - 3, 22, 9, 4);
        fillOut(c, "#5a3a22", 2);
    }
    // Arka kol
    limb(c, [14, -112, 6 - sw * 8, -90, 12 - sw * 6, -72], 9, shade(SHIRT, -0.2));
    // Eğik gövde
    c.beginPath();
    c.moveTo(-14, -56);
    c.bezierCurveTo(-18, -78, -14, -104, 6, -120);
    c.quadraticCurveTo(22, -128, 32, -114);
    c.quadraticCurveTo(30, -88, 20, -58);
    c.closePath();
    fillOut(c, SHIRT);
    c.strokeStyle = shade(SHIRT, -0.25);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(6, -98);
    c.quadraticCurveTo(14, -90, 18, -76);
    c.stroke(); // kırışık
    HUD.rrect(c, -15, -62, 36, 7, 3);
    fillOut(c, "#3a2a20", 1.5); // kemer
    // Baş
    const hx = 38, hy = -132;
    circle(c, hx - 11, hy + 2, 5);
    fillOut(c, SKIN, 2); // kulak
    circle(c, hx, hy, 15);
    fillOut(c, SKIN);
    c.beginPath();
    c.arc(hx - 1, hy - 2, 15, Math.PI * 0.95, Math.PI * 1.85);
    c.lineTo(hx - 4, hy - 8);
    c.closePath();
    fillOut(c, "#4a3426", 2); // saç
    c.fillStyle = "#9aa0a6";
    ellipse(c, hx - 12, hy - 4, 3, 5);
    c.fill(); // kırlaşmış şakak
    circle(c, hx + 15, hy + 1, 4.5);
    fillOut(c, SKIN, 2); // burun
    c.fillStyle = OUT;
    circle(c, hx + 7, hy - 4, 2);
    c.fill(); // göz
    c.strokeStyle = OUT;
    c.lineWidth = 2.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(hx + 3, hy - 10);
    c.lineTo(hx + 11, hy - 9);
    c.stroke(); // kaş
    ellipse(c, hx + 9, hy + 7, 7, 3);
    fillOut(c, "#4a3426", 1.5); // bıyık
    if (tired) { // ter damlası
        c.beginPath();
        c.moveTo(hx - 4, hy - 22);
        c.quadraticCurveTo(hx - 9, hy - 13, hx - 4, hy - 12);
        c.quadraticCurveTo(hx + 1, hy - 13, hx - 4, hy - 22);
        fillOut(c, "#8fd3ff", 1.5);
    }
    // Ön kol + sepet
    limb(c, [22, -112, 40, -92, 56, -90], 9, SHIRT);
    limb(c, [46, -91, 56, -90], 7, SKIN);
    drawHandBasket(c, 58, -88);
    c.restore();
}
function drawHandBasket(c, x, y) {
    c.strokeStyle = OUT;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(x, y + 8, 13, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    c.strokeStyle = "#a86d36";
    c.lineWidth = 2.5;
    c.stroke();
    c.beginPath();
    c.moveTo(x - 18, y + 4);
    c.lineTo(x + 18, y + 4);
    c.lineTo(x + 13, y + 26);
    c.lineTo(x - 13, y + 26);
    c.closePath();
    fillOut(c, "#c8894a");
    c.strokeStyle = "#9c6332";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x - 15, y + 12);
    c.lineTo(x + 15, y + 12);
    c.moveTo(x - 14, y + 19);
    c.lineTo(x + 14, y + 19);
    c.stroke();
}
// ---------- Çocuk ----------
// (x, foot) ayak hizası; ~95 birim, büyük kafalı, enerjik.
export function drawKid(c, x, foot, t, throwing) {
    c.save();
    c.translate(x, foot);
    const bounce = Math.abs(Math.sin(t * 11)) * 8;
    const sw = Math.sin(t * 11);
    groundShadow(c, 0, 0, 22 - bounce * 0.8, 5);
    c.translate(0, -bounce);
    // Bacaklar + ayakkabılar
    for (const k of [-1, 1]) {
        const fx = k * 5 + sw * 8 * k, fy = -6;
        limb(c, [k * 5, -32, fx, fy], 6, SKIN);
        HUD.rrect(c, fx - 6, fy - 3, 14, 8, 4);
        fillOut(c, "#ef476f", 2);
        c.fillStyle = "#fff";
        c.fillRect(fx - 5, fy + 2, 12, 2);
    }
    HUD.rrect(c, -12, -40, 24, 13, 5);
    fillOut(c, "#3d6fd1"); // şort
    // Kollar
    if (throwing) {
        limb(c, [-9, -58, -18, -72, -16, -86], 6, SKIN);
        limb(c, [9, -58, 19, -72, 18, -88], 6, SKIN);
    }
    else {
        limb(c, [-9, -58, -16 + sw * 5, -44], 6, SKIN);
        limb(c, [9, -58, 16 - sw * 5, -44], 6, SKIN);
    }
    // Çizgili tişört
    HUD.rrect(c, -13, -64, 26, 28, 9);
    c.save();
    c.clip();
    c.fillStyle = "#ffd23f";
    c.fillRect(-13, -64, 26, 28);
    c.fillStyle = "#ff9f1c";
    c.fillRect(-13, -54, 26, 4);
    c.fillRect(-13, -46, 26, 4);
    c.restore();
    HUD.rrect(c, -13, -64, 26, 28, 9);
    c.strokeStyle = OUT;
    c.lineWidth = 2.5;
    c.stroke();
    // Büyük kafa
    const hy = -82;
    circle(c, 0, hy, 16);
    fillOut(c, SKIN);
    c.beginPath(); // diken saçlar
    c.moveTo(-16, hy - 2);
    c.lineTo(-15, hy - 16);
    c.lineTo(-8, hy - 12);
    c.lineTo(-5, hy - 24);
    c.lineTo(1, hy - 14);
    c.lineTo(6, hy - 25);
    c.lineTo(9, hy - 13);
    c.lineTo(16, hy - 18);
    c.lineTo(16, hy - 2);
    c.quadraticCurveTo(0, hy - 10, -16, hy - 2);
    c.closePath();
    fillOut(c, "#7a4a24", 2);
    c.fillStyle = "rgba(255,120,120,0.45)";
    circle(c, -10, hy + 5, 4);
    c.fill();
    circle(c, 10, hy + 5, 4);
    c.fill(); // yanak
    for (const ex of [-6, 6]) { // gözler
        ellipse(c, ex, hy - 1, 4, 5);
        fillOut(c, "#fff", 1.5);
        c.fillStyle = OUT;
        circle(c, ex + 1, hy, 2.4);
        c.fill();
        c.fillStyle = "#fff";
        circle(c, ex + 1.8, hy - 1, 0.9);
        c.fill();
    }
    c.beginPath();
    c.moveTo(-7, hy + 7);
    c.quadraticCurveTo(0, hy + 15, 7, hy + 7);
    c.closePath(); // sırıtış
    fillOut(c, "#7a1f1f", 1.5);
    c.fillStyle = "#fff";
    c.fillRect(-3, hy + 7, 3, 3);
    c.restore();
}
// ---------- Eşyalar ----------
// (0,0) merkezli, ~40–56 birim.
export function drawItemLook(c, it, x, y, k = 1) {
    c.save();
    c.translate(x, y);
    if (k !== 1)
        c.scale(k, k);
    const col = it.color, dk = shade(col, -0.3), lt = shade(col, 0.35);
    switch (it.kind) {
        case "top": {
            circle(c, 0, 0, 19);
            fillOut(c, col);
            c.save();
            circle(c, 0, 0, 19);
            c.clip();
            c.strokeStyle = "#fff";
            c.lineWidth = 7;
            c.beginPath();
            c.arc(0, 30, 30, Math.PI * 1.15, Math.PI * 1.85);
            c.stroke();
            c.restore();
            circle(c, 0, 0, 19);
            c.strokeStyle = OUT;
            c.lineWidth = 2.5;
            c.stroke();
            c.fillStyle = "rgba(255,255,255,0.75)";
            ellipse(c, -7, -8, 5, 3, -0.6);
            c.fill();
            break;
        }
        case "ayi": {
            for (const ex of [-12, 12]) {
                circle(c, ex, -22, 7);
                fillOut(c, col, 2);
                c.fillStyle = lt;
                circle(c, ex, -22, 3.5);
                c.fill();
            }
            ellipse(c, 0, 10, 17, 17);
            fillOut(c, col);
            ellipse(c, -16, 8, 6, 8, 0.4);
            fillOut(c, col, 2);
            ellipse(c, 16, 8, 6, 8, -0.4);
            fillOut(c, col, 2);
            c.fillStyle = lt;
            ellipse(c, 0, 13, 9, 9);
            c.fill();
            circle(c, 0, -11, 14);
            fillOut(c, col);
            ellipse(c, 0, -6, 7, 5);
            fillOut(c, lt, 1.5);
            c.fillStyle = OUT;
            circle(c, -5, -14, 2);
            c.fill();
            circle(c, 5, -14, 2);
            c.fill();
            ellipse(c, 0, -8, 2.5, 2);
            c.fill();
            HUD.rrect(c, -8, 1, 16, 5, 2);
            fillOut(c, "#e63946", 1.5); // papyon
            break;
        }
        case "araba": {
            c.beginPath();
            c.moveTo(-24, 6);
            c.lineTo(-24, -4);
            c.quadraticCurveTo(-22, -9, -14, -9);
            c.lineTo(-9, -19);
            c.lineTo(9, -19);
            c.lineTo(15, -9);
            c.quadraticCurveTo(24, -8, 25, 0);
            c.lineTo(25, 6);
            c.closePath();
            fillOut(c, col);
            c.beginPath();
            c.moveTo(-7, -16);
            c.lineTo(-1, -16);
            c.lineTo(-1, -9);
            c.lineTo(-11, -9);
            c.closePath();
            fillOut(c, "#bde4ff", 1.5);
            c.beginPath();
            c.moveTo(2, -16);
            c.lineTo(8, -16);
            c.lineTo(12, -9);
            c.lineTo(2, -9);
            c.closePath();
            fillOut(c, "#bde4ff", 1.5);
            c.fillStyle = "#ffe066";
            c.fillRect(20, -4, 4, 4);
            for (const wx of [-13, 14]) {
                circle(c, wx, 7, 7);
                fillOut(c, "#333");
                c.fillStyle = "#bbb";
                circle(c, wx, 7, 2.8);
                c.fill();
            }
            c.fillStyle = "rgba(255,255,255,0.5)";
            c.fillRect(-20, -5, 12, 2);
            break;
        }
        case "lego": {
            for (const sx of [-10, 10]) {
                HUD.rrect(c, sx - 6, -17, 12, 7, 2);
                fillOut(c, col, 2);
                c.fillStyle = lt;
                c.fillRect(sx - 4, -16, 3, 3);
            }
            HUD.rrect(c, -21, -11, 42, 24, 3);
            fillOut(c, col);
            c.fillStyle = dk;
            c.fillRect(-19.5, 6, 39, 5.5);
            c.fillStyle = "rgba(255,255,255,0.35)";
            c.fillRect(-18, -8, 24, 3);
            break;
        }
        case "kitap": {
            HUD.rrect(c, -18, -14, 40, 30, 3);
            fillOut(c, "#fbf3dc", 2); // sayfa bloğu
            c.strokeStyle = "#d9cfae";
            c.lineWidth = 1;
            c.beginPath();
            for (let i = 0; i < 3; i++) {
                c.moveTo(-14, 10 + i * 2);
                c.lineTo(20, 10 + i * 2);
            }
            c.stroke();
            HUD.rrect(c, -22, -18, 40, 30, 4);
            fillOut(c, col);
            c.fillStyle = dk;
            c.fillRect(-21, -17, 7, 28);
            HUD.rrect(c, -9, -11, 22, 10, 2);
            fillOut(c, "#fff3c4", 1.5);
            break;
        }
        case "defter": {
            HUD.rrect(c, -16, -20, 32, 40, 4);
            fillOut(c, col);
            HUD.rrect(c, -10, -8, 20, 14, 2);
            fillOut(c, "#fff", 1.5);
            c.strokeStyle = "#9bb5d6";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(-7, -2);
            c.lineTo(7, -2);
            c.moveTo(-7, 2);
            c.lineTo(5, 2);
            c.stroke();
            for (let i = 0; i < 5; i++) {
                circle(c, -11 + i * 5.5, -20, 2.6);
                fillOut(c, "#e6e6e6", 1.5);
            }
            c.fillStyle = "rgba(255,255,255,0.3)";
            c.fillRect(10, -16, 3, 30);
            break;
        }
        case "kalem": {
            c.rotate(it.rot);
            c.beginPath();
            c.moveTo(16, -5);
            c.lineTo(28, 0);
            c.lineTo(16, 5);
            c.closePath();
            fillOut(c, "#f2c99a", 2);
            c.fillStyle = "#333";
            c.beginPath();
            c.moveTo(24, -1.7);
            c.lineTo(28, 0);
            c.lineTo(24, 1.7);
            c.closePath();
            c.fill();
            HUD.rrect(c, -20, -5, 37, 10, 2);
            fillOut(c, "#f9c22e", 2);
            c.fillStyle = "#e0a800";
            c.fillRect(-19, 1, 35, 2.5);
            HUD.rrect(c, -26, -5, 7, 10, 1);
            fillOut(c, "#b8bcc4", 2);
            HUD.rrect(c, -32, -5, 7, 10, 3);
            fillOut(c, "#f78fb3", 2);
            break;
        }
        default: drawClothLook(c, it, col, dk, lt);
    }
    c.restore();
}
function drawClothLook(c, it, col, dk, lt) {
    if (!it.ready) {
        // Buruşuk yığın + "2x" çift dokunuş rozeti
        c.beginPath();
        c.moveTo(18, 2);
        c.quadraticCurveTo(30, 8, 27, 16);
        c.lineTo(17, 12);
        c.closePath();
        fillOut(c, col, 2); // sarkan kol
        const blobs = [[-10, 4, 13], [9, 5, 14], [0, -8, 13], [-14, -6, 9], [14, -7, 9]];
        for (const [bx, by, r] of blobs) {
            circle(c, bx, by, r);
            fillOut(c, col, 2);
        }
        c.strokeStyle = dk;
        c.lineWidth = 2;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-14, 0);
        c.quadraticCurveTo(-5, 7, 3, -3);
        c.moveTo(-3, 11);
        c.quadraticCurveTo(6, 4, 15, 10);
        c.moveTo(-6, -14);
        c.quadraticCurveTo(2, -9, 8, -16);
        c.stroke();
        circle(c, 22, -18, 10);
        fillOut(c, "#fff", 2);
        c.fillStyle = "#1d3f80";
        HUD.font(c, 11, "900");
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("2x", 22, -17.5);
        return;
    }
    // Katlanmış, düzgün
    if (it.kind === "tisort") {
        HUD.rrect(c, -20, -14, 40, 30, 4);
        fillOut(c, col);
        c.beginPath();
        c.arc(0, -14, 8, 0, Math.PI);
        fillOut(c, dk, 2);
        c.strokeStyle = dk;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-12, -14);
        c.lineTo(-12, 16);
        c.moveTo(12, -14);
        c.lineTo(12, 16);
        c.stroke();
    }
    else if (it.kind === "pantolon") {
        HUD.rrect(c, -16, -16, 32, 34, 3);
        fillOut(c, col);
        c.fillStyle = dk;
        c.fillRect(-14.5, -14.5, 29, 6);
        c.fillStyle = "#e0c070";
        circle(c, 0, -11.5, 2);
        c.fill();
        c.strokeStyle = lt;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(0, -7);
        c.lineTo(0, 16);
        c.stroke();
    }
    else {
        HUD.rrect(c, -20, -15, 40, 31, 5);
        fillOut(c, col);
        c.fillStyle = lt;
        c.fillRect(-18, -4, 36, 5);
        c.strokeStyle = dk;
        c.lineWidth = 1.5;
        c.beginPath();
        for (let i = 0; i < 7; i++) {
            c.moveTo(-15 + i * 5, 9);
            c.lineTo(-15 + i * 5, 15);
        }
        c.stroke();
    }
    circle(c, 20, -16, 8);
    fillOut(c, "#2ecc71", 2);
    c.strokeStyle = "#fff";
    c.lineWidth = 2.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(16, -16);
    c.lineTo(19, -12.5);
    c.lineTo(24, -19.5);
    c.stroke();
}
// ---------- Sepetler (zeminde duran gerçek kaplar) ----------
export const BASKET_W = 118, BASKET_H = 92;
export function drawBasket(c, cat, label, cx, bottom, k, glow) {
    if (glow) {
        c.fillStyle = glow;
        ellipse(c, cx, bottom - 4, 80 * k, 20 * k);
        c.fill();
    }
    groundShadow(c, cx, bottom - 2, 62 * k, 10 * k, 0.25);
    c.save();
    c.translate(cx, bottom);
    c.scale(k, k);
    if (cat === "oyuncak") {
        // Açık kapaklı ahşap oyuncak sandığı, içinden oyuncaklar görünüyor
        c.beginPath();
        c.moveTo(-54, -64);
        c.lineTo(54, -64);
        c.lineTo(46, -96);
        c.lineTo(-46, -96);
        c.closePath();
        fillOut(c, "#9c6332"); // kapak
        c.fillStyle = "#7d4c24";
        c.fillRect(-44, -90, 88, 4);
        circle(c, -22, -66, 14);
        fillOut(c, "#e63946"); // top
        circle(c, 18, -70, 9);
        fillOut(c, "#c98b4e");
        circle(c, 30, -72, 7);
        fillOut(c, "#c98b4e"); // ayı kulakları
        HUD.rrect(c, -58, -66, 116, 66, 6);
        fillOut(c, "#c8894a");
        c.strokeStyle = "#9c6332";
        c.lineWidth = 2;
        c.beginPath();
        for (const y of [-44, -22]) {
            c.moveTo(-56, y);
            c.lineTo(56, y);
        }
        c.stroke();
        c.fillStyle = "#6d6d6d";
        for (const sx of [-58, 50]) {
            c.fillRect(sx, -66, 8, 10);
            c.fillRect(sx, -10, 8, 10);
        }
        HUD.rrect(c, -58, -68, 116, 8, 3);
        fillOut(c, "#b0753d", 2);
    }
    else if (cat === "canta") {
        // Okul çantası, fermuarı açık
        HUD.rrect(c, -40, -92, 80, 92, 24);
        fillOut(c, "#3a86ff");
        c.fillStyle = "#5c9dff";
        HUD.rrect(c, -34, -84, 12, 70, 6);
        c.fill();
        c.strokeStyle = OUT;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, -92, 12, Math.PI, 0);
        c.stroke(); // tutma sapı
        c.fillStyle = "#1b3a73";
        HUD.rrect(c, -26, -86, 52, 8, 4);
        c.fill(); // açık ağız
        HUD.rrect(c, -30, -48, 60, 40, 12);
        fillOut(c, "#2667cc"); // ön cep
        c.strokeStyle = "#ffd23f";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-24, -40);
        c.lineTo(24, -40);
        c.stroke();
        HUD.rrect(c, 18, -44, 6, 10, 2);
        fillOut(c, "#ffd23f", 1.5);
    }
    else {
        // Delikli çamaşır sepeti, kenarından tişört sarkıyor
        c.beginPath();
        c.moveTo(-56, -70);
        c.lineTo(56, -70);
        c.lineTo(46, 0);
        c.lineTo(-46, 0);
        c.closePath();
        fillOut(c, "#dfe9f5");
        c.fillStyle = "#a9c1dd";
        for (let row = 0; row < 3; row++)
            for (let i = 0; i < 5; i++) {
                const y = -54 + row * 18, inset = row * 3;
                ellipse(c, -36 + inset * 0.5 + i * (18 - inset * 0.25), y, 5, 3);
                c.fill();
            }
        c.beginPath();
        c.moveTo(26, -74);
        c.quadraticCurveTo(44, -66, 40, -44);
        c.lineTo(30, -46);
        c.quadraticCurveTo(32, -60, 18, -70);
        c.closePath();
        fillOut(c, "#ef476f", 2);
        HUD.rrect(c, -60, -78, 120, 12, 6);
        fillOut(c, "#c4d6ec");
    }
    // Etiket
    HUD.font(c, 13, "900");
    const tw = c.measureText(label).width;
    const lw = tw + 30, lx = -lw / 2, ly = -30;
    HUD.rrect(c, lx, ly, lw, 22, 11);
    fillOut(c, "#fffaf0", 2);
    drawIcon(c, cat, lx + 12, ly + 11);
    c.fillStyle = OUT;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText(label, lx + 22, ly + 11.5);
    c.restore();
}
function drawIcon(c, cat, x, y) {
    if (cat === "oyuncak") {
        circle(c, x, y, 6);
        fillOut(c, "#e63946", 1.5);
    }
    else if (cat === "canta") {
        HUD.rrect(c, x - 5, y - 5, 10, 11, 3);
        fillOut(c, "#3a86ff", 1.5);
    }
    else {
        c.beginPath();
        c.moveTo(x - 3, y - 6);
        c.lineTo(x - 7, y - 3);
        c.lineTo(x - 5, y);
        c.lineTo(x - 4, y - 1);
        c.lineTo(x - 4, y + 6);
        c.lineTo(x + 4, y + 6);
        c.lineTo(x + 4, y - 1);
        c.lineTo(x + 5, y);
        c.lineTo(x + 7, y - 3);
        c.lineTo(x + 3, y - 6);
        c.closePath();
        fillOut(c, "#ef476f", 1.5);
    }
}
// ---------- Mini yüzler (mesafe çubuğu) ----------
export function dadFace(c, x, y) {
    circle(c, x, y, 10);
    fillOut(c, SKIN, 2);
    c.beginPath();
    c.arc(x, y - 1, 10, Math.PI * 1.0, Math.PI * 1.9);
    c.closePath();
    fillOut(c, "#4a3426", 1.5);
    ellipse(c, x + 2, y + 4, 4.5, 2);
    c.fillStyle = "#4a3426";
    c.fill();
}
export function kidFace(c, x, y) {
    circle(c, x, y, 10);
    fillOut(c, SKIN, 2);
    c.beginPath();
    c.moveTo(x - 10, y - 2);
    c.lineTo(x - 7, y - 13);
    c.lineTo(x - 2, y - 8);
    c.lineTo(x + 2, y - 14);
    c.lineTo(x + 5, y - 8);
    c.lineTo(x + 10, y - 11);
    c.lineTo(x + 10, y - 2);
    c.closePath();
    fillOut(c, "#7a4a24", 1.5);
    c.fillStyle = "#7a1f1f";
    c.beginPath();
    c.arc(x, y + 3, 4, 0, Math.PI);
    c.fill();
}
const ROOMS = [
    { wall: "#f2e3c9", floor: "#b5835a", floorType: "wood" }, // 1 Salon
    { wall: "#cde8f6", floor: "#e8c7d4", floorType: "carpet" }, // 2 Çocuk odası
    { wall: "#dfe8d6", floor: "#8a5c3a", floorType: "wood" }, // 3 Çalışma odası
    { wall: "#f3dde6", floor: "#b07f55", floorType: "wood" }, // 4 Yatak odası
    { wall: "#ece4d6", floor: "#d9d2c3", floorType: "tiles" }, // 5 Koridor
    { wall: "#f1e2c8", floor: "#a8754c", floorType: "wood" }, // 6 Misafir geliyor
];
export function paintRoom(c, level, w, top, floorY, bottom) {
    const st = ROOMS[level - 1];
    const R = srand(level * 977);
    const fh = floorY - top;
    // Duvar
    const gw = c.createLinearGradient(0, top, 0, floorY);
    gw.addColorStop(0, shade(st.wall, 0.12));
    gw.addColorStop(1, shade(st.wall, -0.06));
    c.fillStyle = gw;
    c.fillRect(0, top, w, fh);
    paintWallpaper(c, level, w, top, floorY, R);
    c.fillStyle = shade(st.wall, 0.3);
    c.fillRect(0, top, w, 7);
    c.fillStyle = shade(st.wall, -0.15);
    c.fillRect(0, top + 7, w, 2);
    // Zemin
    paintFloor(c, st, w, floorY, bottom, R);
    const ao = c.createLinearGradient(0, floorY, 0, floorY + 34);
    ao.addColorStop(0, "rgba(40,20,10,0.28)");
    ao.addColorStop(1, "rgba(40,20,10,0)");
    c.fillStyle = ao;
    c.fillRect(0, floorY, w, 34);
    // Süpürgelik
    c.fillStyle = "#fbf7ef";
    c.fillRect(0, floorY - 12, w, 12);
    c.fillStyle = "rgba(0,0,0,0.12)";
    c.fillRect(0, floorY - 12, w, 2);
    // Oda eşyaları
    paintDecor(c, level, w, top, floorY, bottom, R);
}
function paintWallpaper(c, level, w, top, floorY, R) {
    if (level === 1) {
        c.fillStyle = "rgba(255,255,255,0.22)";
        for (let x = 0; x < w; x += 40)
            c.fillRect(x, top, 18, floorY - top);
    }
    else if (level === 2) {
        for (let i = 0; i < 14; i++) {
            const x = R() * w, y = top + 14 + R() * (floorY - top - 40);
            c.fillStyle = i % 2 ? "rgba(255,255,255,0.7)" : "rgba(255,214,90,0.8)";
            star(c, x, y, 6 + R() * 4);
        }
    }
    else if (level === 3) {
        c.fillStyle = "rgba(0,0,0,0.04)";
        for (let x = 0; x < w; x += 28)
            c.fillRect(x, top, 2, floorY - top);
    }
    else if (level === 4) {
        for (let y = top + 18; y < floorY - 20; y += 30)
            for (let x = (y / 30) % 2 ? 0 : 20; x < w; x += 40) {
                c.fillStyle = "rgba(214,120,160,0.35)";
                circle(c, x, y, 3);
                c.fill();
            }
    }
    else {
        const panelTop = floorY - (floorY - top) * 0.42;
        c.fillStyle = "#d9c8ac";
        c.fillRect(0, panelTop, w, floorY - panelTop);
        c.fillStyle = "#c4b192";
        c.fillRect(0, panelTop, w, 4);
        c.strokeStyle = "rgba(0,0,0,0.12)";
        c.lineWidth = 2;
        for (let x = 14; x < w; x += 90)
            c.strokeRect(x, panelTop + 12, 70, floorY - panelTop - 30);
    }
}
function star(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
        c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
}
function paintFloor(c, st, w, floorY, bottom, R) {
    c.fillStyle = st.floor;
    c.fillRect(0, floorY, w, bottom - floorY);
    if (st.floorType === "wood") {
        let y = floorY, row = 0;
        while (y < bottom) {
            const h = 18 + (y - floorY) * 0.06;
            c.fillStyle = shade(st.floor, (R() - 0.5) * 0.12);
            c.fillRect(0, y, w, h);
            c.fillStyle = "rgba(60,30,10,0.35)";
            c.fillRect(0, y, w, 1.5);
            let x = -R() * 160;
            while (x < w) {
                x += 120 + R() * 140;
                c.fillRect(x, y, 1.5, h);
            }
            c.strokeStyle = "rgba(60,30,10,0.08)";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(0, y + h * 0.55);
            for (let gx = 0; gx < w; gx += 60)
                c.quadraticCurveTo(gx + 30, y + h * (0.4 + R() * 0.3), gx + 60, y + h * 0.55);
            c.stroke();
            y += h;
            row++;
        }
    }
    else if (st.floorType === "carpet") {
        c.fillStyle = "rgba(255,255,255,0.18)";
        for (let i = 0; i < 400; i++) {
            c.fillRect(R() * w, floorY + R() * (bottom - floorY), 2, 2);
        }
    }
    else {
        let y = floorY, row = 0;
        while (y < bottom) {
            const h = 34 + (y - floorY) * 0.1;
            for (let x = (row % 2) * -26, i = 0; x < w; x += 52, i++) {
                c.fillStyle = (i + row) % 2 ? shade(st.floor, -0.08) : shade(st.floor, 0.06);
                c.fillRect(x, y, 52, h);
            }
            y += h;
            row++;
        }
    }
}
function paintWindow(c, x, y, ww, wh, floorY, curtain) {
    // Işık hüzmesi zemine düşer
    c.fillStyle = "rgba(255,248,210,0.16)";
    c.beginPath();
    c.moveTo(x, floorY);
    c.lineTo(x + ww, floorY);
    c.lineTo(x + ww + 70, floorY + 140);
    c.lineTo(x - 30, floorY + 140);
    c.closePath();
    c.fill();
    HUD.rrect(c, x - 6, y - 6, ww + 12, wh + 12, 4);
    fillOut(c, "#fbf7ef");
    const sky = c.createLinearGradient(0, y, 0, y + wh);
    sky.addColorStop(0, "#7cc4f2");
    sky.addColorStop(1, "#cdeafc");
    c.fillStyle = sky;
    c.fillRect(x, y, ww, wh);
    c.fillStyle = "#fff";
    ellipse(c, x + ww * 0.3, y + wh * 0.35, 14, 6);
    c.fill();
    ellipse(c, x + ww * 0.42, y + wh * 0.3, 10, 6);
    c.fill();
    c.fillStyle = "#fbf7ef";
    c.fillRect(x + ww / 2 - 2, y, 4, wh);
    c.fillRect(x, y + wh / 2 - 2, ww, 4);
    HUD.rrect(c, x - 10, y + wh + 4, ww + 20, 7, 2);
    fillOut(c, "#fbf7ef", 2);
    for (const side of [-1, 1]) {
        const cx = side < 0 ? x - 16 : x + ww + 2;
        c.beginPath();
        c.moveTo(cx, y - 10);
        c.lineTo(cx + 14, y - 10);
        c.quadraticCurveTo(cx + 18, y + wh * 0.6, cx + 10, y + wh + 16);
        c.lineTo(cx - 2, y + wh + 16);
        c.closePath();
        fillOut(c, curtain);
    }
    c.fillStyle = "#8a6d4c";
    c.fillRect(x - 22, y - 14, ww + 44, 5);
}
function paintFrame(c, x, y, fw, fh, art) {
    HUD.rrect(c, x, y, fw, fh, 2);
    fillOut(c, "#c8a165");
    c.fillStyle = art;
    c.fillRect(x + 6, y + 6, fw - 12, fh - 12);
    c.fillStyle = "rgba(255,255,255,0.5)";
    c.beginPath();
    c.moveTo(x + 6, y + fh - 6);
    c.lineTo(x + fw * 0.45, y + fh * 0.4);
    c.lineTo(x + fw - 6, y + fh - 6);
    c.closePath();
    c.fill();
}
function paintDecor(c, level, w, top, floorY, bottom, R) {
    const fh = floorY - top;
    const base = floorY + 6; // mobilyalar zemine hafif oturur
    if (level === 1) {
        // Salon: pencere, tablo, kanepe, abajur, saksı, halı
        paintWindow(c, w * 0.58, top + fh * 0.16, 110, fh * 0.48, floorY, "#c0392b");
        paintFrame(c, w * 0.1, top + fh * 0.2, 70, 50, "#88b3d1");
        groundShadow(c, w * 0.32 + 110, base, 125, 9);
        HUD.rrect(c, w * 0.32, base - 74, 220, 50, 16);
        fillOut(c, "#4f6fae"); // sırt
        for (let i = 0; i < 3; i++) {
            HUD.rrect(c, w * 0.32 + 12 + i * 66, base - 68, 64, 36, 12);
            fillOut(c, "#6385c6", 2);
        }
        HUD.rrect(c, w * 0.32 - 4, base - 36, 228, 28, 10);
        fillOut(c, "#5a7bbb"); // oturak
        HUD.rrect(c, w * 0.32 - 14, base - 56, 26, 50, 10);
        fillOut(c, "#4f6fae");
        HUD.rrect(c, w * 0.32 + 208, base - 56, 26, 50, 10);
        fillOut(c, "#4f6fae");
        c.fillStyle = "#3a2a20";
        c.fillRect(w * 0.32 + 6, base - 8, 6, 8);
        c.fillRect(w * 0.32 + 208, base - 8, 6, 8);
        // Abajur
        c.strokeStyle = OUT;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(w * 0.88, base);
        c.lineTo(w * 0.88, top + fh * 0.3);
        c.stroke();
        c.beginPath();
        c.moveTo(w * 0.88 - 22, top + fh * 0.32);
        c.lineTo(w * 0.88 + 22, top + fh * 0.32);
        c.lineTo(w * 0.88 + 14, top + fh * 0.12);
        c.lineTo(w * 0.88 - 14, top + fh * 0.12);
        c.closePath();
        fillOut(c, "#ffe8a3");
        // Saksı
        for (const [dx, dy, r] of [[-10, -46, 14], [8, -52, 16], [0, -64, 13]]) {
            circle(c, w * 0.5 + dx, base + dy, r);
            fillOut(c, "#4caf50", 2);
        }
        c.beginPath();
        c.moveTo(w * 0.5 - 16, base - 34);
        c.lineTo(w * 0.5 + 16, base - 34);
        c.lineTo(w * 0.5 + 12, base);
        c.lineTo(w * 0.5 - 12, base);
        c.closePath();
        fillOut(c, "#d9773a");
        paintRug(c, w * 0.3, floorY + 50, w * 0.42, Math.min(110, bottom - floorY - 120), "#b5523b", "#e9c46a");
    }
    else if (level === 2) {
        // Çocuk odası: pencere, raf, küçük yatak, gökkuşağı halı
        paintWindow(c, w * 0.12, top + fh * 0.18, 90, fh * 0.45, floorY, "#4cc9f0");
        const sx = w * 0.42;
        HUD.rrect(c, sx, top + fh * 0.42, 150, 9, 2);
        fillOut(c, "#c08552", 2);
        const toys = ["#e63946", "#3a86ff", "#ffd23f", "#2ecc71", "#9b5de5"];
        for (let i = 0; i < 5; i++) {
            HUD.rrect(c, sx + 8 + i * 28, top + fh * 0.42 - 20, 20, 20, 3);
            fillOut(c, toys[i], 2);
        }
        groundShadow(c, w * 0.78 + 80, base, 95, 8);
        HUD.rrect(c, w * 0.78, base - 64, 14, 64, 4);
        fillOut(c, "#f4a261", 2);
        HUD.rrect(c, w * 0.78 + 10, base - 38, 150, 30, 8);
        fillOut(c, "#ffffff");
        HUD.rrect(c, w * 0.78 + 50, base - 42, 110, 34, 8);
        fillOut(c, "#9b5de5");
        HUD.rrect(c, w * 0.78 + 16, base - 52, 36, 18, 8);
        fillOut(c, "#fff", 2);
        const cx = w * 0.5, cy = floorY + 80;
        const cols = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4"];
        for (let i = 0; i < 4; i++) {
            ellipse(c, cx, cy, 170 - i * 34, 44 - i * 9);
            c.fillStyle = cols[i];
            c.fill();
        }
    }
    else if (level === 3) {
        // Çalışma odası: kitaplık, mantar pano, masa + laptop + lamba, sandalye
        const bx = w * 0.08;
        HUD.rrect(c, bx, top + 10, 120, fh - 4, 3);
        fillOut(c, "#7b5434");
        const shelves = 3, sh = (fh - 20) / shelves;
        for (let r = 0; r < shelves; r++) {
            let x = bx + 8;
            const y0 = top + 16 + r * sh;
            while (x < bx + 108) {
                const bw = 7 + R() * 7, bh = sh - 12 - R() * 10;
                c.fillStyle = ["#c0392b", "#2980b9", "#27ae60", "#f39c12", "#8e44ad", "#16a085"][Math.floor(R() * 6)];
                c.fillRect(x, y0 + sh - 8 - bh, bw, bh);
                x += bw + 1.5;
            }
            c.fillStyle = "#5a3d24";
            c.fillRect(bx + 4, y0 + sh - 8, 112, 5);
        }
        HUD.rrect(c, w * 0.36, top + fh * 0.18, 110, 64, 4);
        fillOut(c, "#d4a373");
        for (let i = 0; i < 4; i++) {
            c.fillStyle = ["#ffd23f", "#a0e7e5", "#ffaebc", "#b4f8c8"][i];
            c.fillRect(w * 0.36 + 10 + i * 24, top + fh * 0.18 + 12 + (i % 2) * 16, 18, 18);
        }
        const dx = w * 0.62;
        groundShadow(c, dx + 90, base, 105, 8);
        HUD.rrect(c, dx, base - 58, 180, 12, 3);
        fillOut(c, "#6f4c2b");
        c.fillStyle = "#5a3d24";
        c.fillRect(dx + 8, base - 46, 9, 46);
        c.fillRect(dx + 163, base - 46, 9, 46);
        HUD.rrect(c, dx + 40, base - 92, 58, 36, 3);
        fillOut(c, "#3d4452"); // laptop ekranı
        c.fillStyle = "#7cc4f2";
        c.fillRect(dx + 45, base - 87, 48, 26);
        HUD.rrect(c, dx + 32, base - 60, 74, 5, 2);
        fillOut(c, "#b0b6c0", 1.5);
        c.strokeStyle = OUT;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(dx + 150, base - 58);
        c.lineTo(dx + 138, base - 92);
        c.lineTo(dx + 156, base - 106);
        c.stroke();
        c.beginPath();
        c.moveTo(dx + 150, base - 118);
        c.lineTo(dx + 174, base - 104);
        c.lineTo(dx + 158, base - 94);
        c.closePath();
        fillOut(c, "#ffd23f");
    }
    else if (level === 4) {
        // Yatak odası: pencere, büyük yatak, komodin + lamba, gardırop, yan halı
        paintWindow(c, w * 0.08, top + fh * 0.16, 90, fh * 0.48, floorY, "#f7aef8");
        const bx = w * 0.36;
        groundShadow(c, bx + 120, base, 135, 9);
        HUD.rrect(c, bx, base - 96, 20, 96, 6);
        fillOut(c, "#8e6e53"); // başlık
        HUD.rrect(c, bx + 14, base - 40, 230, 32, 6);
        fillOut(c, "#fdfdfd");
        HUD.rrect(c, bx + 24, base - 58, 50, 22, 10);
        fillOut(c, "#fff", 2); // yastık
        HUD.rrect(c, bx + 84, base - 46, 166, 40, 8);
        fillOut(c, "#6c8ebf"); // battaniye
        c.fillStyle = "#88a8d6";
        c.fillRect(bx + 86, base - 44, 162, 8);
        c.fillStyle = "#5a3d24";
        c.fillRect(bx + 236, base - 10, 8, 10);
        HUD.rrect(c, bx + 262, base - 44, 40, 44, 3);
        fillOut(c, "#a47551"); // komodin
        c.strokeStyle = OUT;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(bx + 282, base - 44);
        c.lineTo(bx + 282, base - 62);
        c.stroke();
        c.beginPath();
        c.moveTo(bx + 268, base - 60);
        c.lineTo(bx + 296, base - 60);
        c.lineTo(bx + 290, base - 78);
        c.lineTo(bx + 274, base - 78);
        c.closePath();
        fillOut(c, "#ffe8a3");
        const wx = w * 0.84;
        HUD.rrect(c, wx, top + 12, 100, fh + 2, 4);
        fillOut(c, "#a47551");
        c.fillStyle = "#8a6240";
        c.fillRect(wx + 49, top + 16, 2, fh - 8);
        HUD.rrect(c, wx + 38, top + fh * 0.5, 5, 16, 2);
        fillOut(c, "#ffd23f", 1.5);
        HUD.rrect(c, wx + 57, top + fh * 0.5, 5, 16, 2);
        fillOut(c, "#ffd23f", 1.5);
        paintRug(c, w * 0.12, floorY + 40, w * 0.22, Math.min(80, bottom - floorY - 120), "#e9c46a", "#f4a261");
    }
    else {
        // Koridor / Misafir: kapılar, askılık, uzun yolluk; finalde süslemeler
        for (let i = 0; i < 3; i++) {
            const dx = w * (0.22 + i * 0.24);
            HUD.rrect(c, dx - 6, top + 8, 82, fh - 2, 3);
            fillOut(c, "#f6efe4", 2);
            HUD.rrect(c, dx, top + 14, 70, fh - 8, 2);
            fillOut(c, i === 1 && level === 6 ? "#2a9d8f" : "#b08356");
            c.strokeStyle = "rgba(0,0,0,0.15)";
            c.lineWidth = 2;
            c.strokeRect(dx + 10, top + 24, 50, (fh - 30) * 0.4);
            c.strokeRect(dx + 10, top + 30 + (fh - 30) * 0.45, 50, (fh - 30) * 0.4);
            circle(c, dx + 60, top + fh * 0.6, 4);
            fillOut(c, "#ffd23f", 1.5);
        }
        const hx = w * 0.07;
        c.strokeStyle = OUT;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(hx, top + 24);
        c.lineTo(hx + 56, top + 24);
        c.stroke();
        for (const [ox, col] of [[8, "#e76f51"], [30, "#264653"]]) {
            c.beginPath();
            c.moveTo(hx + ox, top + 26);
            c.lineTo(hx + ox - 12, top + 80);
            c.lineTo(hx + ox + 14, top + 80);
            c.closePath();
            fillOut(c, col);
        }
        HUD.rrect(c, w * 0.15, floorY + 40, w * 0.7, 40, 6);
        fillOut(c, "#b5523b", 2);
        c.fillStyle = "#e9c46a";
        c.fillRect(w * 0.15 + 8, floorY + 46, w * 0.7 - 16, 3);
        c.fillRect(w * 0.15 + 8, floorY + 71, w * 0.7 - 16, 3);
        if (level === 6) {
            // Bayrak süsü + saat + "Misafir geliyor!" levhası
            const cols = ["#e63946", "#ffd23f", "#2ecc71", "#3a86ff", "#9b5de5"];
            c.strokeStyle = OUT;
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(0, top + 16);
            c.quadraticCurveTo(w / 2, top + 40, w, top + 16);
            c.stroke();
            for (let x = 10, i = 0; x < w; x += 34, i++) {
                const t = x / w, y = top + 16 + 4 * t * (1 - t) * 24;
                c.beginPath();
                c.moveTo(x - 10, y);
                c.lineTo(x + 10, y);
                c.lineTo(x, y + 18);
                c.closePath();
                fillOut(c, cols[i % 5], 1.5);
            }
            const sx = w * 0.46 + 35;
            HUD.rrect(c, sx - 70, top + fh * 0.42, 140, 28, 8);
            fillOut(c, "#1d3f80");
            c.fillStyle = "#fff";
            HUD.font(c, 14, "900");
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillText("Misafir geliyor!", sx, top + fh * 0.42 + 14.5);
            const kx = w * 0.92, ky = top + fh * 0.4;
            circle(c, kx, ky, 18);
            fillOut(c, "#fff");
            c.strokeStyle = OUT;
            c.lineWidth = 2.5;
            c.beginPath();
            c.moveTo(kx, ky);
            c.lineTo(kx, ky - 11);
            c.moveTo(kx, ky);
            c.lineTo(kx + 9, ky + 3);
            c.stroke();
        }
    }
}
function paintRug(c, x, y, w, h, a, b) {
    if (h < 30)
        return;
    HUD.rrect(c, x, y, w, h, 10);
    fillOut(c, a, 2);
    HUD.rrect(c, x + 8, y + 8, w - 16, h - 16, 6);
    c.strokeStyle = b;
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = b;
    for (let i = 0; i < 5; i++) {
        const cx = x + w * (0.2 + i * 0.15);
        ellipse(c, cx, y + h / 2, 6, 6);
        c.fill();
    }
}
