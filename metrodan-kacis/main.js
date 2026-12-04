// Metrodan Kaçış — çevrimdışı canvas oyunu.
// Tüm görseller kodla çizilir; harici görsel/ses dosyası yoktur.
"use strict";
// ---------- Kalıcı veri (localStorage) ----------
const KEY_BEST = "metrodan_kacis_best";
const KEY_INTRO = "metrodan_kacis_seen_intro";
function storeGet(key) {
    try {
        return localStorage.getItem(key);
    }
    catch {
        return null;
    }
}
function storeSet(key, value) {
    try {
        localStorage.setItem(key, value);
    }
    catch { /* gizli mod vb. */ }
}
function getBest() {
    const n = parseInt(storeGet(KEY_BEST) || "0", 10);
    return isFinite(n) && n > 0 ? n : 0;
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
const JUMP_V = 780;
const DOUBLE_JUMP_V = 600;
const GAP_START = 170; // Paris ile aradaki başlangıç mesafesi
const GAP_MAX = 220;
const GAP_CATCH = 30; // bunun altına düşerse yakalanırsın
const STATION_LEN = 1600; // istasyon peronunun uzunluğu
const STATION_EVERY = 5200;
const LOADING_TIME = 1.2;
// ---------- DOM ----------
const canvas = document.getElementById("oyun");
const ctx = canvas.getContext("2d", { alpha: false });
const el = (id) => document.getElementById(id);
const ekranGiris = el("ekran-giris");
const ekranDuraklat = el("ekran-duraklat");
const ekranSon = el("ekran-son");
const btnDuraklat = el("btn-duraklat");
function show(e) { e.classList.remove("gizli"); }
function hide(e) { e.classList.add("gizli"); }
// ---------- Ekran ölçüleri ----------
let dpr = 1, scale = 1, viewW = 520, viewH = 360, groundY = 300, runnerX = 200;
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2); // 2x üstü pil harcar, fark edilmez
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(h / 360, w / 440);
    viewW = w / scale;
    viewH = h / scale;
    groundY = Math.min(viewH - 60, viewH * 0.5 + 170);
    runnerX = Math.max(190, Math.min(viewW * 0.42, 360));
    const cs = getComputedStyle(el("safe"));
    safe.top = (parseFloat(cs.paddingTop) || 0) / scale;
    safe.right = (parseFloat(cs.paddingRight) || 0) / scale;
    safe.bottom = (parseFloat(cs.paddingBottom) || 0) / scale;
    safe.left = (parseFloat(cs.paddingLeft) || 0) / scale;
    if (state !== "PLAYING" && state !== "LOADING")
        render();
}
let state = "LOADING";
const g = {
    time: 0, speed: 280, distance: 0, bonus: 0, score: 0, cookies: 0,
    gap: GAP_START,
    runY: 0, vy: 0, jumps: 0, phase: 0, stumble: 0,
    obstacles: [],
    treats: [],
    popups: [],
    nextObstacle: 600, nextCookie: 300,
    station: null,
    stationIdx: 1, stationDir: 1, nextStationAt: 3600, lastStation: "Koru",
    banner: "", bannerSub: "", bannerColor: "#1f4e9c", bannerLife: 0,
    shake: 0, caught: -1, startedAt: 0, bgOff: 0,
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
    g.jumps = 0;
    g.phase = 0;
    g.stumble = 0;
    g.obstacles = [];
    g.treats = [];
    g.popups = [];
    g.nextObstacle = 700;
    g.nextCookie = 250;
    g.station = null;
    g.stationIdx = 1;
    g.stationDir = 1;
    g.nextStationAt = 3600;
    g.lastStation = DURAKLAR[0].ad;
    setBanner(DURAKLAR[0].ad + "'dan hareket", "Sonraki durak: " + DURAKLAR[1].ad, hatRengi(DURAKLAR[0].hat), 2.4);
    g.shake = 0;
    g.caught = -1;
    g.startedAt = performance.now();
    g.bgOff = 0;
}
function setBanner(text, sub, color, life) {
    g.banner = text;
    g.bannerSub = sub;
    g.bannerColor = color;
    g.bannerLife = life;
}
function difficulty() { return Math.min(1, g.score / 2500); }
function rand(a, b) { return a + Math.random() * (b - a); }
function vibrate(ms) { try {
    if (navigator.vibrate)
        navigator.vibrate(ms);
}
catch { /* yok say */ } }
// ---------- Girdi ----------
function jump() {
    if (state !== "PLAYING" || g.caught >= 0)
        return;
    if (performance.now() - g.startedAt < 150)
        return; // "Başla" dokunuşu zıplatmasın
    if (g.runY <= 0.01) {
        g.vy = JUMP_V;
        g.jumps = 1;
    }
    else if (g.jumps < 2) {
        g.vy = DOUBLE_JUMP_V;
        g.jumps = 2;
    }
}
canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); jump(); });
window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        if (state === "PLAYING") {
            e.preventDefault();
            jump();
        }
    }
    else if ((e.code === "KeyP" || e.code === "Escape") && state === "PLAYING") {
        pauseGame();
    }
});
document.addEventListener("contextmenu", (e) => e.preventDefault());
// ---------- Akış ----------
function startGame() {
    hide(ekranGiris);
    hide(ekranSon);
    hide(ekranDuraklat);
    show(btnDuraklat);
    resetGame();
    state = "PLAYING";
    lastTs = 0;
    requestFrame();
}
function pauseGame() {
    if (state !== "PLAYING")
        return;
    state = "PAUSED";
    hide(btnDuraklat);
    show(ekranDuraklat);
    render();
}
function resumeGame() {
    if (state !== "PAUSED")
        return;
    hide(ekranDuraklat);
    show(btnDuraklat);
    state = "PLAYING";
    g.startedAt = performance.now();
    lastTs = 0;
    requestFrame();
}
function endGame() {
    state = "GAMEOVER";
    hide(btnDuraklat);
    const best = getBest();
    const isRecord = g.score > best;
    if (isRecord)
        storeSet(KEY_BEST, String(g.score));
    el("son-skor").textContent = String(g.score);
    el("son-rekor").textContent = String(Math.max(best, g.score));
    el("son-durak").textContent = "Son geçilen durak: " + g.lastStation;
    if (isRecord)
        show(el("yeni-rekor"));
    else
        hide(el("yeni-rekor"));
    show(ekranSon);
    render();
}
el("btn-basla").addEventListener("click", () => { storeSet(KEY_INTRO, "1"); startGame(); });
el("btn-tekrar").addEventListener("click", startGame);
el("btn-devam").addEventListener("click", resumeGame);
btnDuraklat.addEventListener("pointerdown", (e) => e.stopPropagation());
btnDuraklat.addEventListener("click", pauseGame);
document.addEventListener("visibilitychange", () => {
    if (document.hidden)
        pauseGame();
});
// ---------- Döngü ----------
let rafId = 0, lastTs = 0, loadT = 0;
function requestFrame() { if (!rafId)
    rafId = requestAnimationFrame(frame); }
function frame(ts) {
    rafId = 0;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (state === "LOADING") {
        loadT += dt;
        drawLoading(Math.min(1, loadT / LOADING_TIME));
        if (loadT >= LOADING_TIME)
            finishLoading();
        else
            requestFrame();
        return;
    }
    if (state === "PLAYING") {
        update(dt);
        render();
        if (state === "PLAYING")
            requestFrame();
    }
}
function finishLoading() {
    if (storeGet(KEY_INTRO) === "1") {
        startGame();
    }
    else {
        state = "INTRO";
        render();
        show(ekranGiris);
    }
}
// ---------- Güncelleme ----------
function update(dt) {
    g.time += dt;
    if (g.bannerLife > 0)
        g.bannerLife -= dt;
    if (g.shake > 0)
        g.shake = Math.max(0, g.shake - dt);
    // Yakalanma animasyonu
    if (g.caught >= 0) {
        g.caught += dt;
        g.gap = Math.max(-40, g.gap - 260 * dt);
        g.runY = Math.max(0, g.runY - 400 * dt);
        for (const p of g.popups)
            p.life -= dt;
        if (g.caught > 0.8)
            endGame();
        return;
    }
    const d = difficulty();
    const targetSpeed = 280 + 250 * d;
    g.speed += (targetSpeed - g.speed) * Math.min(1, dt * 0.8);
    if (g.stumble > 0)
        g.stumble = Math.max(0, g.stumble - dt);
    const v = g.speed * (g.stumble > 0 ? 0.65 : 1);
    const dx = v * dt;
    g.distance += dx;
    g.bgOff += dx;
    g.phase += dt * (8 + v / 40);
    // Zıplama fiziği (runY: yerden yükseklik)
    if (g.runY > 0 || g.vy > 0) {
        g.vy -= GRAVITY * dt;
        g.runY += g.vy * dt;
        if (g.runY <= 0) {
            g.runY = 0;
            g.vy = 0;
            g.jumps = 0;
        }
    }
    // Paris: sürekli bastırır, temiz koşu ve çerezler mesafeyi açar
    const pressure = 9 + 11 * d;
    const recover = 7;
    g.gap = Math.min(GAP_MAX, g.gap + (recover - pressure) * dt);
    // İstasyon zamanlaması
    if (!g.station && g.distance >= g.nextStationAt)
        spawnStation();
    const quiet = g.station !== null || g.distance > g.nextStationAt - 900;
    // Engel üretimi
    g.nextObstacle -= dx;
    if (g.nextObstacle <= 0) {
        if (!quiet)
            spawnObstacle(d);
        const minSpace = 520 - 220 * d + g.speed * 0.3;
        g.nextObstacle = rand(minSpace, minSpace + 480 - 260 * d);
    }
    // Çerez üretimi
    g.nextCookie -= dx;
    if (g.nextCookie <= 0) {
        if (!g.station)
            spawnCookieRow();
        g.nextCookie = rand(520, 900);
    }
    // Hareket + çarpışma
    const footY = groundY - g.runY;
    const rL = runnerX - 13, rR = runnerX + 13, rT = footY - 64, rB = footY;
    for (const o of g.obstacles) {
        o.x -= dx;
        if (o.hit || g.stumble > 0)
            continue;
        const oT = groundY - o.h + 4;
        if (rR > o.x + 4 && rL < o.x + o.w - 4 && rB > oT && rT < groundY) {
            o.hit = true;
            g.stumble = 0.8;
            g.gap -= 40 + 15 * d;
            g.shake = 0.3;
            vibrate(50);
            addPopup(runnerX, footY - 80, "Ah!", "#ff8a65");
        }
    }
    g.obstacles = g.obstacles.filter((o) => o.x + o.w > -60);
    const cx = runnerX, cy = footY - 34;
    for (const c of g.treats) {
        c.x -= dx;
        c.spin += dt * 3;
        if (!c.taken && Math.abs(c.x - cx) < 26 && Math.abs(c.y - cy) < 40) {
            c.taken = true;
            g.cookies++;
            g.bonus += 10;
            g.gap = Math.min(GAP_MAX, g.gap + 9);
            addPopup(c.x, c.y - 14, "+10", "#ffcf6e");
        }
    }
    g.treats = g.treats.filter((c) => !c.taken && c.x > -40);
    // İstasyon geçişi
    const st = g.station;
    if (st) {
        st.x -= dx;
        if (!st.passed && st.x + st.len < runnerX) {
            st.passed = true;
            const durak = DURAKLAR[st.idx];
            g.lastStation = durak.ad;
            g.bonus += 25;
            addPopup(runnerX, footY - 90, "+25 " + durak.ad, "#7cf29a");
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
        }
    }
    for (const p of g.popups) {
        p.life -= dt;
        p.y -= 40 * dt;
    }
    g.popups = g.popups.filter((p) => p.life > 0);
    g.score = Math.floor(g.distance / 30) + g.bonus;
    if (g.gap <= GAP_CATCH) {
        g.caught = 0;
        g.shake = 0.5;
        vibrate(200);
    }
}
function addPopup(x, y, text, color) {
    g.popups.push({ x, y, text, color, life: 0.9 });
}
function spawnObstacle(d) {
    const r = Math.random();
    let kind, w, h;
    if (r < 0.32) {
        kind = 0;
        w = 36;
        h = 30;
    } // bavul
    else if (r < 0.58) {
        kind = 1;
        w = 24;
        h = 48;
    } // turnike
    else if (r < 0.82) {
        kind = 2;
        w = 30;
        h = 40;
    } // ıslak zemin levhası
    else {
        kind = 3;
        w = 72;
        h = 30;
    } // iki bavul
    if (kind === 3 && d < 0.15) {
        kind = 0;
        w = 36;
    }
    const x = viewW + 40;
    g.obstacles.push({ x, w, h, kind, hit: false });
    if (Math.random() < 0.4) {
        // Engelin üstünde zıplama yayı boyunca çerezler
        for (let i = 0; i < 3; i++) {
            g.treats.push({ x: x + w / 2 + (i - 1) * 40, y: groundY - h - 60 - (i === 1 ? 25 : 0), taken: false, spin: i });
        }
        g.nextCookie = Math.max(g.nextCookie, 260);
    }
}
function spawnCookieRow() {
    const n = 3 + Math.floor(Math.random() * 3);
    const heights = [30, 30, 75, 115];
    const h = heights[Math.floor(Math.random() * heights.length)];
    const x0 = viewW + 30;
    // engelin içine denk gelmesin
    for (const o of g.obstacles)
        if (o.x > viewW - 40 && h < 60)
            return;
    for (let i = 0; i < n; i++) {
        g.treats.push({ x: x0 + i * 42, y: groundY - h, taken: false, spin: i });
    }
}
function spawnStation() {
    const idx = g.stationIdx;
    const durak = DURAKLAR[idx];
    g.station = { x: viewW + 20, len: STATION_LEN, idx, passed: false };
    setBanner(durak.ad, "İstasyon · " + durak.hat, hatRengi(durak.hat), 2.6);
    // Peronda bonus çerezler (dinlenme anı)
    for (let k = 0; k < 3; k++) {
        const base = viewW + 260 + k * 440;
        for (let i = 0; i < 4; i++) {
            g.treats.push({ x: base + i * 40, y: groundY - (k === 1 ? 85 : 32), taken: false, spin: i });
        }
    }
}
// ---------- Çizim yardımcıları ----------
function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
function fitText(text, maxW, size, weight = "800") {
    let s = size;
    ctx.font = `${weight} ${s}px system-ui, -apple-system, sans-serif`;
    while (s > 9 && ctx.measureText(text).width > maxW) {
        s -= 1;
        ctx.font = `${weight} ${s}px system-ui, -apple-system, sans-serif`;
    }
}
function font(size, weight = "700") {
    ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
}
// ---------- Arka plan: metro tüneli ----------
function drawBackground(off) {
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
    for (let x = -o; x < viewW + lampGap; x += lampGap) {
        ctx.fillStyle = "rgba(255, 214, 120, 0.10)";
        ctx.fillRect(x - 30, wallTop + 8, 80, 50);
        ctx.fillStyle = "#ffd678";
        ctx.fillRect(x, wallTop + 18, 20, 6);
    }
    // Zemin: balast + traversler + ray
    ctx.fillStyle = "#2a2622";
    ctx.fillRect(0, groundY, viewW, viewH - groundY);
    const sl = 46;
    o = off % sl;
    ctx.fillStyle = "#4a3b2c";
    for (let x = -o; x < viewW + sl; x += sl)
        ctx.fillRect(x, groundY + 7, 30, 8);
    ctx.fillStyle = "#8e98a3";
    ctx.fillRect(0, groundY, viewW, 6);
    ctx.fillStyle = "#c9d1da";
    ctx.fillRect(0, groundY, viewW, 2);
    if (viewH - groundY > 40) {
        const gb = ctx.createLinearGradient(0, groundY + 16, 0, viewH);
        gb.addColorStop(0, "rgba(0,0,0,0)");
        gb.addColorStop(1, "rgba(0,0,0,0.55)");
        ctx.fillStyle = gb;
        ctx.fillRect(0, groundY + 16, viewW, viewH - groundY - 16);
    }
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
    // Bekleyen yolcu siluetleri (sabit, istasyona göre)
    ctx.fillStyle = "rgba(40,44,60,0.55)";
    for (let x = x0 + 220; x < x1 - 80; x += 330) {
        if (x < -30 || x > viewW + 30)
            continue;
        ctx.beginPath();
        ctx.arc(x, groundY - 62, 8, 0, Math.PI * 2);
        ctx.fill();
        rrect(x - 9, groundY - 53, 18, 34, 6);
        ctx.fill();
        ctx.fillRect(x - 7, groundY - 22, 5, 22);
        ctx.fillRect(x + 2, groundY - 22, 5, 22);
    }
    // Peron zemini + sarı güvenlik çizgisi
    ctx.fillStyle = "#b8b1a2";
    ctx.fillRect(a, groundY, b - a, 18);
    ctx.fillStyle = "#f2c230";
    ctx.fillRect(a, groundY + 3, b - a, 4);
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
    if (o.kind === 0 || o.kind === 3) {
        const count = o.kind === 3 ? 2 : 1;
        for (let i = 0; i < count; i++) {
            const bx = x + i * 36;
            ctx.fillStyle = i === 0 ? "#c0392b" : "#8e44ad";
            rrect(bx, base - 30, 34, 30, 5);
            ctx.fill();
            ctx.fillStyle = "rgba(0,0,0,0.25)";
            ctx.fillRect(bx + 10, base - 30, 3, 30);
            ctx.fillRect(bx + 21, base - 30, 3, 30);
            ctx.strokeStyle = "#2c2c2c";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx + 11, base - 30);
            ctx.lineTo(bx + 11, base - 37);
            ctx.lineTo(bx + 23, base - 37);
            ctx.lineTo(bx + 23, base - 30);
            ctx.stroke();
        }
    }
    else if (o.kind === 1) {
        // Turnike
        ctx.fillStyle = "#7f8c8d";
        rrect(x, base - 48, 24, 48, 4);
        ctx.fill();
        ctx.fillStyle = "#bdc3c7";
        ctx.fillRect(x + 3, base - 45, 18, 8);
        ctx.fillStyle = "#e74c3c";
        ctx.beginPath();
        ctx.arc(x + 12, base - 41, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#95a5a6";
        ctx.fillRect(x - 14, base - 28, 14, 5);
    }
    else {
        // Islak zemin levhası
        ctx.fillStyle = "#f1c40f";
        ctx.beginPath();
        ctx.moveTo(x + 15, base - 40);
        ctx.lineTo(x + 30, base);
        ctx.lineTo(x, base);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#2c2c2c";
        ctx.fillRect(x + 13.5, base - 27, 3, 13);
        ctx.fillRect(x + 13.5, base - 11, 3, 3);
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
// ---------- Koşucu (sırtında laptop çantalı adam) ----------
function drawRunner(x, footY, phase, air, blink) {
    if (blink && Math.floor(g.time * 14) % 2 === 0)
        ctx.globalAlpha = 0.45;
    const hipY = footY - 30, shoulderY = footY - 54, headY = footY - 64;
    const s = air ? 0.6 : Math.sin(phase);
    ctx.lineCap = "round";
    // Arka bacak
    drawLeg(x, hipY, footY, air ? -0.5 : -s, "#1c2740");
    // Arka kol
    drawArm(x - 1, shoulderY + 3, air ? -1.2 : s * 0.9, "#c75b3c");
    // LAPTOP ÇANTASI (sırtta, gövdenin arkasında)
    const bx = x - 25, by = shoulderY - 3, bw = 19, bh = 30;
    ctx.fillStyle = "#2b2f38";
    rrect(bx, by, bw, bh, 3);
    ctx.fill();
    ctx.fillStyle = "#3d4452"; // kapak
    rrect(bx, by, bw, 11, 3);
    ctx.fill();
    ctx.fillStyle = "#f39c12"; // toka
    ctx.fillRect(bx + 7, by + 9, 5, 5);
    ctx.strokeStyle = "#555d6e";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 3, by + 17, bw - 6, 9); // laptop bölmesi
    ctx.strokeStyle = "#1a1d24";
    ctx.lineWidth = 2; // sap
    ctx.beginPath();
    ctx.moveTo(bx + 5, by);
    ctx.quadraticCurveTo(bx + 9.5, by - 6, bx + 14, by);
    ctx.stroke();
    // Gövde (gömlek)
    ctx.fillStyle = "#1fa38a";
    rrect(x - 8, shoulderY, 17, hipY - shoulderY + 3, 5);
    ctx.fill();
    // Omuz askısı: çantadan göğse çapraz
    ctx.strokeStyle = "#14161c";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(bx + bw - 2, by + 2);
    ctx.lineTo(x + 8, hipY - 1);
    ctx.stroke();
    ctx.strokeStyle = "#f39c12";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + bw - 2, by + 2);
    ctx.lineTo(x + 8, hipY - 1);
    ctx.stroke();
    ctx.lineCap = "round";
    // Ön bacak
    drawLeg(x, hipY, footY, air ? 0.9 : s, "#24324f");
    // Baş
    ctx.fillStyle = "#f1c27d";
    ctx.beginPath();
    ctx.arc(x + 2, headY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3b2a1e";
    ctx.beginPath();
    ctx.arc(x + 1, headY - 2, 9, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.fillStyle = "#222";
    ctx.beginPath();
    ctx.arc(x + 6, headY, 1.4, 0, Math.PI * 2);
    ctx.fill();
    // Ön kol
    drawArm(x + 2, shoulderY + 3, air ? 1.4 : -s * 0.9, "#1fa38a");
    ctx.globalAlpha = 1;
}
function drawLeg(x, hipY, footY, swing, color) {
    const len = (footY - hipY) / 2;
    const kx = x + Math.sin(swing * 0.8) * len, ky = hipY + Math.cos(swing * 0.8) * len;
    const fx = kx + Math.sin(swing * 0.8 - 0.5 - Math.max(0, -swing) * 0.6) * len;
    const fy = Math.min(footY, ky + Math.cos(swing * 0.8 - 0.5) * len);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, hipY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.fillStyle = "#111";
    rrect(fx - 3, fy - 3, 10, 5, 2);
    ctx.fill();
}
function drawArm(x, y, swing, color) {
    const len = 11;
    const ex = x + Math.sin(swing) * len, ey = y + Math.cos(swing) * len;
    const hx = ex + Math.sin(swing + 1.2) * len, hy = ey + Math.cos(swing + 1.2) * len;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = "#f1c27d";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();
}
// ---------- Paris: dev patates adam ----------
const SPOTS = [[-25, -30, 6, 4], [20, 15, 7, 5], [-30, 30, 5, 4], [10, -50, 4, 3], [-5, 45, 6, 4], [32, -12, 4, 3]];
function drawParis(cx, footY, t, danger) {
    const rx = 58, ry = 76;
    const bob = Math.abs(Math.sin(t * 9)) * 6;
    const cy = footY - ry - 22 - bob;
    ctx.lineCap = "round";
    // Bacaklar
    const ls = Math.sin(t * 12) * 10;
    ctx.strokeStyle = "#8a5a2b";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + ry - 12);
    ctx.lineTo(cx - 20 + ls, footY - 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 20, cy + ry - 12);
    ctx.lineTo(cx + 20 - ls, footY - 3);
    ctx.stroke();
    ctx.fillStyle = "#3a2412";
    ctx.beginPath();
    ctx.ellipse(cx - 16 + ls, footY - 3, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 24 - ls, footY - 3, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arka kol
    const arm = Math.sin(t * 10);
    drawParisArm(cx - rx + 12, cy - 5, -1.9 - arm * 0.6);
    // Gövde
    const gr = ctx.createRadialGradient(cx - 20, cy - 30, 10, cx, cy, ry);
    gr.addColorStop(0, "#e9c784");
    gr.addColorStop(1, "#b5853f");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8f6530";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "rgba(130, 88, 40, 0.55)";
    for (const [sx, sy, w, h] of SPOTS) {
        ctx.beginPath();
        ctx.ellipse(cx + sx, cy + sy, w, h, 0.3, 0, Math.PI * 2);
        ctx.fill();
    }
    // Gözler
    const ey = cy - 30;
    for (const ex of [cx + 12, cx + 40]) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.ellipse(ex, ey, 11, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#5c3d1a";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#1a1a1a";
        ctx.beginPath();
        ctx.arc(ex + 4, ey + 2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ex + 6, ey, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }
    // Kızgın kaşlar
    ctx.strokeStyle = "#4a2f12";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + 2, ey - 19);
    ctx.lineTo(cx + 22, ey - 13);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 50, ey - 19);
    ctx.lineTo(cx + 31, ey - 13);
    ctx.stroke();
    // Ağız (yaklaştıkça açılır)
    const open = 4 + danger * 14;
    ctx.fillStyle = "#5a1d12";
    ctx.beginPath();
    ctx.ellipse(cx + 28, cy + 2, 16, open, 0, 0, Math.PI * 2);
    ctx.fill();
    if (danger > 0.4) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(cx + 18, cy + 2 - open + 1, 6, 5);
        ctx.fillRect(cx + 32, cy + 2 - open + 1, 6, 5);
    }
    // Ön kol
    drawParisArm(cx + rx - 10, cy + 5, 1.6 + arm * 0.7);
    // İsim etiketi
    font(14, "900");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ty = cy - ry - 16;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    rrect(cx - 30, ty - 11, 60, 22, 8);
    ctx.fill();
    ctx.fillStyle = "#ffcf6e";
    ctx.fillText("Paris", cx, ty + 1);
}
function drawParisArm(x, y, ang) {
    const len = 30;
    const ex = x + Math.sin(ang) * len, ey = y + Math.cos(ang) * len;
    ctx.strokeStyle = "#a8763a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = "#c79a55";
    ctx.beginPath();
    ctx.arc(ex, ey, 8, 0, Math.PI * 2);
    ctx.fill();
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
    const btn = 62 / scale;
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
    // Dikey ekranda boş kalan üst alana hat haritası
    const mapTop = chipY + 40, mapBottom = groundY - 230 - 58 - 20;
    if (mapBottom - mapTop >= 110)
        drawRouteMap(mapTop, Math.min(mapBottom, mapTop + 115));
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
    // İlk saniyelerde ipucu
    if (g.time < 3.5) {
        ctx.globalAlpha = Math.min(1, 3.5 - g.time);
        font(16, "800");
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffcf6e";
        const hy = viewH - groundY > 90 ? (groundY + viewH) / 2 : groundY + 30;
        ctx.fillText("Ekrana dokun = zıpla", viewW / 2, Math.min(hy, viewH - safe.bottom - 20));
        ctx.globalAlpha = 1;
    }
}
// Hat haritası: önceki 2 durak, sıradaki durak ve sonraki 2 durak
function drawRouteMap(y0, y1) {
    const st = g.station;
    const cur = st && !st.passed ? st.idx : g.stationIdx; // hedef durak
    const dir = g.stationDir;
    const x0 = safe.left + 34, x1 = viewW - safe.right - 80;
    const ly = y0 + 26;
    ctx.fillStyle = "rgba(20,24,36,0.7)";
    rrect(safe.left + 12, y0, viewW - safe.left - safe.right - 24, y1 - y0, 14);
    ctx.fill();
    const items = [];
    for (let i = -2; i <= 2; i++)
        items.push(cur + i * dir);
    const step = (x1 - x0) / 4;
    // ilerleme: önceki duraktan hedefe ne kadar yaklaşıldı
    let prog = 0;
    if (st && !st.passed)
        prog = 1;
    else
        prog = Math.max(0, Math.min(1, 1 - (g.nextStationAt - g.distance) / STATION_EVERY));
    for (let i = 0; i < 4; i++) {
        const a = items[i], b = items[i + 1];
        if (a < 0 || b < 0 || a >= DURAKLAR.length || b >= DURAKLAR.length)
            continue;
        ctx.fillStyle = i < 1 ? "rgba(255,255,255,0.35)" : hatRengi(DURAKLAR[dir > 0 ? b : a].hat);
        ctx.fillRect(x0 + i * step, ly - 3, step, 6);
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 5; i++) {
        const idx = items[i];
        if (idx < 0 || idx >= DURAKLAR.length)
            continue;
        const x = x0 + i * step;
        ctx.fillStyle = i < 2 ? "#8a90a2" : "#fff";
        ctx.beginPath();
        ctx.arc(x, ly, i === 2 ? 8 : 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hatRengi(DURAKLAR[idx].hat);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.save();
        ctx.translate(x - 3, ly + 16);
        ctx.rotate(0.75);
        fitText(DURAKLAR[idx].ad, (y1 - ly - 24) * 1.25, i === 2 ? 14 : 12, i === 2 ? "900" : "600");
        ctx.fillStyle = i === 2 ? "#ffcf6e" : i < 2 ? "#8a90a2" : "#e6e9f2";
        ctx.fillText(DURAKLAR[idx].ad, 0, 0);
        ctx.restore();
    }
    // Koşucu işareti (önceki durak ile hedef arasında)
    const mx = x0 + step * (1 + prog);
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(mx, ly - 7);
    ctx.lineTo(mx - 7, ly - 18);
    ctx.lineTo(mx + 7, ly - 18);
    ctx.closePath();
    ctx.fill();
}
let bestCache = -1;
function getBestCached() { if (bestCache < 0 || state !== "PLAYING")
    bestCache = getBest(); return bestCache; }
function dangerLevel() { return Math.max(0, Math.min(1, 1 - (g.gap - GAP_CATCH) / (GAP_MAX - GAP_CATCH))); }
// ---------- Ana çizim ----------
function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sh = g.shake > 0 ? g.shake * 10 : 0;
    const ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, ox * dpr, oy * dpr);
    drawBackground(g.bgOff);
    if (g.station)
        drawStation(g.station);
    for (const o of g.obstacles)
        if (o.x < viewW + 80)
            drawObstacle(o);
    for (const c of g.treats)
        if (c.x < viewW + 30)
            drawCookie(c.x, c.y, c.spin);
    // Dar (dikey) ekranlarda Paris görünür kalsın diye mesafe görsel olarak sıkıştırılır
    const k = Math.min(1, (runnerX - 90) / GAP_MAX);
    const parisRight = runnerX - 18 - g.gap * k;
    drawParis(parisRight - 58, groundY, g.time, dangerLevel());
    drawRunner(runnerX, groundY - g.runY, g.phase, g.runY > 0, g.stumble > 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const p of g.popups) {
        ctx.globalAlpha = Math.min(1, p.life * 2);
        font(16, "900");
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    if (state === "PLAYING" || state === "PAUSED")
        drawHUD();
    // Tehlike: kenarlarda kırmızı parıltı
    const danger = dangerLevel();
    if (state === "PLAYING" && danger > 0.65) {
        const pulse = 0.5 + 0.5 * Math.sin(g.time * 10);
        ctx.fillStyle = `rgba(255, 40, 30, ${(danger - 0.65) * 0.5 * pulse})`;
        ctx.fillRect(0, 0, 18, viewH);
    }
}
// ---------- Yükleme ekranı ----------
function drawLoading(p) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.fillStyle = "#0d0f15";
    ctx.fillRect(0, 0, viewW, viewH);
    const cx = viewW / 2, cy = viewH / 2 - 30;
    // Çerez
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "#d99a4e";
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a8692c";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#4a2a14";
    for (const [x, y] of [[-25, -20], [18, -28], [28, 12], [-14, 24], [2, -2], [-34, 6], [12, 34]]) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    // Koşucu silueti (çantalı)
    const bounce = Math.abs(Math.sin(p * Math.PI * 3)) * 8;
    ctx.save();
    ctx.translate(cx + 6, cy + 20 - bounce);
    ctx.fillStyle = "#0d0f15";
    ctx.beginPath();
    ctx.arc(10, -52, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(0.25);
    rrect(-2, -42, 18, 30, 6);
    ctx.fill();
    ctx.restore();
    rrect(-22, -44, 16, 24, 3);
    ctx.fill(); // çanta
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0d0f15";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-14, 4);
    ctx.lineTo(-24, 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -14);
    ctx.lineTo(18, -2);
    ctx.lineTo(16, 16);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(8, -36);
    ctx.lineTo(24, -24);
    ctx.lineTo(34, -34);
    ctx.stroke();
    ctx.restore();
    // Yazılar
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    font(30, "900");
    ctx.fillStyle = "#ffcf6e";
    ctx.fillText("Metrodan Kaçış", cx, cy + 92);
    font(15, "600");
    ctx.fillStyle = "#a9b1c7";
    ctx.fillText("Çerezler hazırlanıyor...", cx, cy + 124);
    const bw = 180;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    rrect(cx - bw / 2, cy + 144, bw, 8, 4);
    ctx.fill();
    ctx.fillStyle = "#ffb347";
    rrect(cx - bw / 2, cy + 144, Math.max(8, bw * p), 8, 4);
    ctx.fill();
}
// ---------- Başlat ----------
window.addEventListener("resize", resize);
window.addEventListener("orientationchange", () => setTimeout(resize, 200));
resetGame();
g.bannerLife = 0;
resize();
requestFrame();
if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => { });
    });
}
