// Uygulama kabuğu + yönlendirici: LOADING → INTRO (yalnızca ilk sefer) → MENU → GAME
import { APP_NAME, APP_VERSION } from "./core/config.js";
import { view, initScale, applyWorld, BASE_H } from "./core/scale.js";
import { initOrientation, isPortrait, tryLandscapeFullscreen } from "./core/orientation.js";
import { initInput, setHandlers, toWorld } from "./core/input.js";
import { KEYS, getStr, setStr, getNum, setNum, migrateLegacy } from "./core/storage.js";
import * as HUD from "./core/hud.js";
import * as Audio from "./core/audio.js";
import * as Haptics from "./core/haptics.js";
import metro, { debug as metroDebug, openLevel, levelStars, ALBUM, drawAlbumPortrait } from "./games/cerez-kacisi/game.js";
import daginik, { LEVELS, unlockedLevel, debug as dagitDebug } from "./games/dagit-topla/game.js";
const GAMES = [metro, daginik];
const LOADING_TIME = 1.2;
let mode = "LOADING";
let active = null;
let activeParams = {};
let lastResult = null;
let paused = false, autoPaused = false, ended = false, countdown = 0;
let rafId = 0, lastTs = 0, loadT = 0;
// ---------- DOM ----------
const canvas = document.getElementById("oyun");
const ctx = canvas.getContext("2d", { alpha: false });
const $ = (id) => document.getElementById(id);
const show = (e) => e.classList.remove("gizli");
const hide = (e) => e.classList.add("gizli");
const ekranGiris = $("ekran-giris"), ekranMenu = $("ekran-menu"), ekranMola = $("ekran-mola"), ekranSon = $("ekran-son");
const btnMola = $("btn-mola");
const btnSes = $("btn-ses");
// ---------- Ses: ilk dokunuşta açılır, düğmeyle kapanır ----------
function showSound() { btnSes.textContent = Audio.isMuted() ? "🔇" : "🔊"; btnSes.setAttribute("aria-label", Audio.isMuted() ? "Sesi aç" : "Sesi kapat"); }
window.addEventListener("pointerdown", () => Audio.unlock(), true);
window.addEventListener("keydown", () => Audio.unlock(), true);
btnSes.addEventListener("click", () => { Audio.unlock(); Audio.setMuted(!Audio.isMuted()); showSound(); });
showSound();
// Titreşim düğmesi: menüde ve molada görünür (oyun sırasında ekranı kalabalıklaştırmasın)
const btnTit = $("btn-titresim");
function showVib() {
    btnTit.classList.toggle("kapali", !Haptics.isOn());
    btnTit.setAttribute("aria-label", Haptics.isOn() ? "Titreşimi kapat" : "Titreşimi aç");
}
btnTit.addEventListener("click", () => { Haptics.setOn(!Haptics.isOn()); showVib(); if (Haptics.isOn())
    Haptics.buzz(40); });
showVib();
if (!Haptics.supported())
    hide(btnTit); // iPhone: titreşim yok, düğme de yok
document.title = APP_NAME;
$("surum").textContent = "Sürüm " + APP_VERSION;
document.querySelectorAll("[data-app-name]").forEach((e) => { e.textContent = APP_NAME; });
// ---------- Başlatma ----------
migrateLegacy();
initScale(canvas, onResize);
initInput(canvas);
initOrientation($("ekran-cevir"), onOrientation);
function onResize() {
    if (active && active.onResize)
        active.onResize();
    if (mode === "GAME" && active && (paused || ended) && !isPortrait())
        active.render();
    if (mode === "MENU") {
        drawMenuBackground();
        drawPreviews();
    }
    if (mode === "INTRO")
        drawMenuBackground();
}
function onOrientation(portrait) {
    if (portrait) {
        if (mode === "GAME" && !paused && !ended)
            pauseGame(true);
    }
    else {
        if (mode === "GAME" && paused && autoPaused)
            resumeGame();
        onResize();
    }
}
// ---------- Döngü: yalnızca aktif oyun güncellenir/çizilir ----------
function requestFrame() { if (!rafId)
    rafId = requestAnimationFrame(frame); }
function frame(ts) {
    rafId = 0;
    const dt = lastTs ? Math.min(0.25, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (mode === "LOADING") {
        loadT += dt;
        drawLoading(Math.min(1, loadT / LOADING_TIME));
        if (loadT >= LOADING_TIME)
            finishLoading();
        else
            requestFrame();
        return;
    }
    if (mode !== "GAME" || !active || paused || ended)
        return;
    if (isPortrait())
        return;
    if (countdown > 0) {
        countdown -= dt;
        active.render();
        drawCountdown();
    }
    else {
        active.update(dt);
        if (active)
            active.render();
    }
    if (mode === "GAME" && active && !paused && !ended)
        requestFrame();
}
function finishLoading() {
    if (getStr(KEYS.seenIntro) === "1")
        toMenu();
    else {
        mode = "INTRO";
        drawMenuBackground();
        show(ekranGiris);
    }
}
// ---------- Oyun yaşam döngüsü ----------
function startGame(id, params) {
    if (active) {
        active.destroy();
        active = null;
    }
    setHandlers(null, null);
    const g = GAMES.find((x) => x.id === id);
    if (!g) {
        toMenu();
        return;
    }
    tryLandscapeFullscreen();
    hide(ekranMenu);
    hide(ekranSon);
    hide(ekranMola);
    hide(ekranGiris);
    hide($("menu-sol"));
    hide($("ekran-album"));
    show(btnMola);
    hide(btnTit);
    setStr(KEYS.lastGame, id);
    mode = "GAME";
    active = g;
    activeParams = params;
    paused = false;
    autoPaused = false;
    ended = false;
    countdown = 0;
    Audio.setPaused(false);
    clearCanvas();
    g.start({ ctx, view, params, toWorld, gameOver });
    setHandlers((e) => { if (active && !paused && !ended && countdown <= 0)
        active.onPointer(e); }, (code) => {
        if (code === "Escape" || code === "KeyP") {
            if (!paused)
                pauseGame(false);
            return;
        }
        if (active && active.onKey && !paused && !ended && countdown <= 0)
            active.onKey(code);
    });
    lastTs = 0;
    requestFrame();
}
function pauseGame(auto) {
    if (mode !== "GAME" || paused || ended)
        return;
    paused = true;
    autoPaused = auto;
    Audio.setPaused(true);
    hide(btnMola);
    if (Haptics.supported())
        show(btnTit);
    if (!auto)
        show(ekranMola);
}
function resumeGame() {
    if (mode !== "GAME" || !paused)
        return;
    paused = false;
    autoPaused = false;
    Audio.setPaused(false);
    hide(ekranMola);
    show(btnMola);
    hide(btnTit);
    countdown = 1.5; // 3-2-1, kaldığı yerden devam
    lastTs = 0;
    requestFrame();
}
function gameOver(r) {
    if (!active)
        return;
    ended = true;
    lastResult = r;
    hide(btnMola);
    const best = getNum(active.bestKey, 0);
    const isRecord = r.score > best;
    if (isRecord) {
        setNum(active.bestKey, r.score);
        if (best > 0)
            Audio.sfx.record();
    }
    Audio.music.stop();
    $("son-baslik").textContent = r.title;
    $("son-detay").textContent = r.detail || "";
    $("son-skor").textContent = String(r.score);
    $("son-rekor").textContent = String(Math.max(best, r.score));
    (isRecord ? show : hide)($("yeni-rekor"));
    const nextBtn = $("btn-sonraki");
    if (r.next) {
        nextBtn.textContent = r.next.label;
        show(nextBtn);
    }
    else
        hide(nextBtn);
    show(ekranSon);
}
function toMenu() {
    if (active) {
        active.destroy();
        active = null;
    }
    Audio.music.stop();
    Audio.setPaused(false);
    setHandlers(null, null);
    mode = "MENU";
    paused = false;
    ended = false;
    countdown = 0;
    hide(btnMola);
    hide(ekranSon);
    hide(ekranMola);
    hide(ekranGiris);
    if (Haptics.supported())
        show(btnTit);
    clearCanvas();
    fillMenu();
    show(ekranMenu);
    show($("menu-sol"));
    drawMenuBackground();
    drawPreviews();
}
// ---------- Düğmeler ----------
$("btn-basla").addEventListener("click", () => { setStr(KEYS.seenIntro, "1"); tryLandscapeFullscreen(); toMenu(); });
$("btn-devam").addEventListener("click", resumeGame);
$("btn-mola-menu").addEventListener("click", toMenu);
btnMola.addEventListener("click", () => pauseGame(false));
$("btn-tekrar").addEventListener("click", () => { if (active)
    startGame(active.id, activeParams); });
$("btn-sonraki").addEventListener("click", () => { if (active && lastResult && lastResult.next)
    startGame(active.id, lastResult.next.params); });
$("btn-son-menu").addEventListener("click", toMenu);
$("kart-cerez-kacisi").addEventListener("click", (e) => {
    // Bölüm çipine dokunulduysa o bölüm, değilse 1. bölüm (istenen bölümden başlanabilir)
    const chip = e.target.closest(".bolum");
    if (chip && chip.classList.contains("kilitli")) {
        // Kilitli bölüm: kısa bir uyarı göster, oyunu başlatma
        const n = Number(chip.dataset.bolum);
        chip.textContent = "🔒 Önce " + (n - 1) + ". bölüm";
        clearTimeout(Number(chip.dataset.t || 0));
        chip.dataset.t = String(setTimeout(() => { chip.textContent = "🔒 " + (chip.dataset.ad || ""); }, 1600));
        return;
    }
    startGame("cerez-kacisi", { bolum: chip ? Number(chip.dataset.bolum) : 1 });
});
// Hikâye: Lokma Lütfi'nin başına gelenleri baştan izle (sonra 1. bölüm başlar)
$("btn-hikaye").addEventListener("click", () => startGame("cerez-kacisi", { bolum: 1, hikaye: 1 }));
// Albüm: bitirilen her bölümün kovalayanı açılır; en sonda Lütfi'nin kendisi
const ekranAlbum = $("ekran-album");
$("btn-album").addEventListener("click", openAlbum);
$("btn-album-kapat").addEventListener("click", () => hide(ekranAlbum));
ekranAlbum.addEventListener("click", (e) => { if (e.target === ekranAlbum)
    hide(ekranAlbum); });
function openAlbum() {
    const box = $("album-kartlar");
    box.innerHTML = "";
    let acik = 0, toplam = 0;
    const bolumAd = ["Ankara Metrosu", "Erciyes Dağı", "Karadeniz", "İstanbul", "Kapadokya", "Antep–Urfa", "Final: Ankara"];
    ALBUM.forEach((a, i) => {
        const n = i + 1, y = levelStars(n), open = y > 0;
        if (open)
            acik++;
        toplam += y;
        const k = document.createElement("div");
        k.className = "akart" + (open ? " acik" : "");
        const cv = document.createElement("canvas");
        k.appendChild(cv);
        const bol = document.createElement("div");
        bol.className = "bol";
        bol.textContent = n + ". Bölüm · " + bolumAd[i];
        const ad = document.createElement("div");
        ad.className = "ad";
        ad.textContent = open ? a.ad : "???";
        const soz = document.createElement("div");
        soz.className = "soz";
        soz.textContent = open ? "“" + a.soz + "”" : "🔒 " + n + ". bölümü bitirince açılır";
        const yil = document.createElement("div");
        yil.className = "yil";
        yil.innerHTML = "★".repeat(y) + "<i>" + "★".repeat(3 - y) + "</i>";
        k.append(bol, ad, soz, yil);
        box.appendChild(k);
    });
    $("album-alt").textContent = acik + " / " + ALBUM.length + " kart · " + toplam + " / " + ALBUM.length * 3 + " yıldız";
    show(ekranAlbum);
    // resimler kart ölçüsü belli olunca çizilir
    box.querySelectorAll("canvas").forEach((cv, i) => {
        const r = cv.getBoundingClientRect();
        cv.width = Math.round(r.width * view.dpr);
        cv.height = Math.round(r.height * view.dpr);
        drawAlbumPortrait(cv.getContext("2d"), cv.width, cv.height, i + 1, levelStars(i + 1) === 0);
    });
}
$("kart-dagit-topla").addEventListener("click", (e) => {
    // Seviye çipine dokunulduysa o seviye, değilse açık olan en yüksek seviye
    const chip = e.target.closest(".cip");
    if (chip) {
        if (!chip.disabled)
            startGame("dagit-topla", { level: Number(chip.dataset.level) });
        return;
    }
    startGame("dagit-topla", { level: unlockedLevel() });
});
document.addEventListener("visibilitychange", () => { if (document.hidden)
    pauseGame(false); });
// ---------- Menü ----------
function fillMenu() {
    const last = getStr(KEYS.lastGame);
    for (const g of GAMES) {
        const card = $("kart-" + g.id);
        card.classList.toggle("son", last === g.id);
        card.querySelector(".baslik").textContent = g.title;
        card.querySelector(".alt").textContent = g.subtitle;
        card.querySelector(".rekor b").textContent = String(getNum(g.bestKey, 0));
    }
    // Metrodan Kaçış bölüm çipleri: 1. bölüm hep açık, biten bölümün ardından gelen kalıcı olarak açılır
    const acik = openLevel();
    document.querySelectorAll("#bolumler .bolum").forEach((b) => {
        const n = Number(b.dataset.bolum);
        if (!b.dataset.ad)
            b.dataset.ad = b.textContent || "";
        const kilitli = n > acik;
        b.classList.toggle("kilitli", kilitli);
        b.setAttribute("aria-disabled", kilitli ? "true" : "false");
        const y = levelStars(n);
        b.textContent = kilitli ? "🔒 " + b.dataset.ad : b.dataset.ad + (y > 0 ? " " + "★".repeat(y) : "");
    });
    // Dağınık seviye çipleri
    const box = $("seviyeler");
    box.innerHTML = "";
    const open = unlockedLevel();
    LEVELS.forEach((lv, i) => {
        const n = i + 1;
        const b = document.createElement("button");
        b.className = "cip" + (n <= open ? "" : " kilitli");
        b.textContent = n <= open ? String(n) : "🔒";
        b.title = `${n}. ${lv.name}`;
        b.disabled = n > open;
        b.dataset.level = String(n);
        box.appendChild(b);
    });
}
function drawPreviews() {
    for (const g of GAMES) {
        const cv = document.querySelector(`#kart-${g.id} canvas`);
        if (!cv || !g.drawPreview)
            continue;
        const r = cv.getBoundingClientRect();
        if (r.width < 2 || r.height < 2)
            continue;
        cv.width = Math.round(r.width * view.dpr);
        cv.height = Math.round(r.height * view.dpr);
        const c = cv.getContext("2d");
        g.drawPreview(c, cv.width, cv.height);
    }
}
// ---------- Kabuk çizimleri ----------
function clearCanvas() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = HUD.PALET.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}
function drawMenuBackground() {
    clearCanvas();
    applyWorld(ctx);
    const W = view.worldW;
    ctx.fillStyle = "#151a26";
    for (let x = 0; x < W; x += 140)
        ctx.fillRect(x, 0, 16, BASE_H);
    ctx.fillStyle = "#8e98a3";
    ctx.fillRect(0, BASE_H - 40, W, 6);
    ctx.fillStyle = "#4a3b2c";
    for (let x = 0; x < W; x += 46)
        ctx.fillRect(x, BASE_H - 33, 30, 8);
}
function drawLogo(cx, cy, s) {
    // Pattis: sevimli patates (Paris'in tatlı kuzeni) + çerez
    const OUT = "#2b2233";
    ctx.lineJoin = "round";
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 74 * s, 54 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(cx - 20 * s, cy - 30 * s, 8 * s, cx, cy, 80 * s);
    g.addColorStop(0, "#f2d18f");
    g.addColorStop(1, "#c4914a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58 * s, 72 * s, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4 * s;
    ctx.stroke();
    ctx.fillStyle = "rgba(140,95,45,0.5)";
    for (const [x, y, r] of [[-28, -30, 5], [24, 28, 6], [-20, 40, 4], [30, -44, 4]]) {
        ctx.beginPath();
        ctx.ellipse(cx + x * s, cy + y * s, r * s, r * 0.7 * s, 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    for (const ex of [-18, 16]) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.ellipse(cx + ex * s, cy - 14 * s, 11 * s, 13 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3 * s;
        ctx.stroke();
        ctx.fillStyle = OUT;
        ctx.beginPath();
        ctx.arc(cx + (ex + 2) * s, cy - 12 * s, 5.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(cx + (ex + 4) * s, cy - 15 * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = "rgba(255,120,120,0.5)";
    ctx.beginPath();
    ctx.arc(cx - 32 * s, cy + 6 * s, 7 * s, 0, Math.PI * 2);
    ctx.arc(cx + 30 * s, cy + 6 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a1f1f";
    ctx.beginPath();
    ctx.moveTo(cx - 14 * s, cy + 12 * s);
    ctx.quadraticCurveTo(cx, cy + 32 * s, cx + 14 * s, cy + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    const kx = cx + 58 * s, ky = cy + 44 * s;
    ctx.fillStyle = "#d99a4e";
    ctx.beginPath();
    ctx.arc(kx, ky, 22 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.fillStyle = "#4a2a14";
    for (const [x, y] of [[-8, -7], [7, -9], [9, 5], [-5, 9], [0, 0]]) {
        ctx.beginPath();
        ctx.arc(kx + x * s, ky + y * s, 2.8 * s, 0, Math.PI * 2);
        ctx.fill();
    }
}
function drawLoading(p) {
    drawMenuBackground();
    const cx = view.worldW / 2, cy = BASE_H / 2 - 50;
    drawLogo(cx, cy, 1);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    HUD.font(ctx, 34, "900");
    ctx.fillStyle = HUD.PALET.gold;
    ctx.fillText(APP_NAME, cx, cy + 118);
    HUD.font(ctx, 17, "600");
    ctx.fillStyle = HUD.PALET.soft;
    ctx.fillText("Oyunlar hazırlanıyor...", cx, cy + 150);
    HUD.drawBar(ctx, cx - 110, cy + 172, 220, 10, p, HUD.PALET.orange);
}
function drawCountdown() {
    applyWorld(ctx);
    const n = Math.max(1, Math.ceil(countdown / 0.5));
    const cx = view.worldW / 2, cy = BASE_H / 2;
    ctx.fillStyle = "rgba(13,15,21,0.55)";
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = HUD.PALET.gold;
    HUD.font(ctx, 64, "900");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(n), cx, cy + 3);
}
// ---------- Test erişimi (yalnızca ?test) ----------
if (location.search.indexOf("test") >= 0) {
    window.__mok = {
        metro: metroDebug, dagit: dagitDebug, view, audio: Audio.debugState,
        state: () => ({ mode, active: active ? active.id : null, paused, autoPaused, ended, countdown, raf: rafId }),
    };
}
// ---------- Başla ----------
requestFrame();
if ("serviceWorker" in navigator && location.protocol !== "file:") {
    // Güncelleme: yüklü uygulama arka planda açık kalabildiği için yeni sürüm açılışta ve
    // uygulamaya her dönüşte aranır. Yeni sürüm devreye girince oyun ortasında değilse sayfa yenilenir.
    let reg = null;
    let reloadWanted = false;
    const hadController = !!navigator.serviceWorker.controller;
    const check = () => { if (reg && navigator.onLine !== false)
        reg.update().catch(() => { }); };
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").then((r) => { reg = r; check(); }).catch(() => { });
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden)
        check(); });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController)
            return; // ilk kurulum: yenilemeye gerek yok
        if (mode === "GAME" && !ended)
            reloadWanted = true;
        else
            location.reload();
    });
    // Oyun bitip menüye dönülünce bekleyen güncelleme uygulanır
    window.setInterval(() => { if (reloadWanted && (mode !== "GAME" || ended))
        location.reload(); }, 1000);
}
