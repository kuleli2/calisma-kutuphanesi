// Ses motoru: hiçbir ses dosyası yok, her şey Web Audio ile kodda üretilir (çevrimdışı çalışır).
// Tarayıcılar sesi ancak bir dokunuştan sonra açar: unlock() ilk dokunuşta çağrılır.
import { KEYS, getStr, setStr } from "./storage.js";
let ac = null;
let master, sfxBus, musicBus, musicFilter;
let noiseBuf;
let muted = getStr(KEYS.sound) === "0";
let paused = false;
function ensure() {
    if (ac)
        return ac;
    const AC = window.AudioContext
        || window.webkitAudioContext;
    if (!AC)
        return null;
    try {
        ac = new AC();
    }
    catch {
        return null;
    }
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ac.destination);
    sfxBus = ac.createGain();
    sfxBus.gain.value = 0.7;
    sfxBus.connect(master);
    musicFilter = ac.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 2600;
    musicFilter.connect(master);
    musicBus = ac.createGain();
    musicBus.gain.value = 0.3;
    musicBus.connect(musicFilter);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++)
        d[i] = Math.random() * 2 - 1;
    return ac;
}
/** İlk dokunuşta/tuşta çağrılır: ses bağlamını açar. */
export function unlock() {
    const c = ensure();
    if (c && c.state === "suspended" && !paused)
        c.resume().catch(() => { });
}
export function isMuted() { return muted; }
export function setMuted(m) {
    muted = m;
    setStr(KEYS.sound, m ? "0" : "1");
    if (ac)
        master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.02);
}
/** Mola / oyun sonu / sekme gizli: her şey susar ve zaman durur. */
export function setPaused(p) {
    paused = p;
    if (!ac)
        return;
    if (p)
        ac.suspend().catch(() => { });
    else
        ac.resume().catch(() => { });
}
document.addEventListener("visibilitychange", () => {
    if (!ac)
        return;
    if (document.hidden)
        ac.suspend().catch(() => { });
    else if (!paused)
        ac.resume().catch(() => { });
});
const live = () => ac !== null && !muted && ac.state === "running";
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// ---------- Yapı taşları ----------
function tone(freq, dur, type, vol, opt = {}) {
    var _a;
    if (!ac)
        return;
    const t = ac.currentTime + (opt.delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (opt.to)
        o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t + dur);
    const a = (_a = opt.attack) !== null && _a !== void 0 ? _a : 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(opt.bus || sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
}
function noise(dur, vol, ftype, freq, opt = {}) {
    var _a, _b;
    if (!ac)
        return;
    const t = ac.currentTime + (opt.delay || 0);
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = ftype;
    f.Q.value = (_a = opt.q) !== null && _a !== void 0 ? _a : 1;
    f.frequency.setValueAtTime(freq, t);
    if (opt.to)
        f.frequency.exponentialRampToValueAtTime(opt.to, t + dur);
    const g = ac.createGain();
    const a = (_b = opt.attack) !== null && _b !== void 0 ? _b : 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(opt.bus || sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
}
// ---------- Efektler ----------
export const sfx = {
    jump() { if (live())
        tone(330, 0.16, "square", 0.12, { to: 700 }); },
    slide() { if (live())
        noise(0.32, 0.25, "bandpass", 1800, { to: 350, q: 1.5 }); },
    land() { if (live())
        noise(0.07, 0.18, "lowpass", 500); },
    cookie(streak) {
        if (!live())
            return;
        const base = 880 * Math.pow(2, Math.min(streak, 8) / 12);
        tone(base, 0.07, "triangle", 0.22);
        tone(base * 1.5, 0.12, "triangle", 0.2, { delay: 0.06 });
    },
    hit() {
        if (!live())
            return;
        tone(260, 0.22, "square", 0.22, { to: 70 });
        noise(0.15, 0.35, "lowpass", 900);
    },
    bump() {
        if (!live())
            return;
        tone(392, 0.12, "triangle", 0.25);
        tone(294, 0.2, "triangle", 0.25, { delay: 0.12 });
        noise(0.1, 0.2, "lowpass", 700);
    },
    chime() {
        if (!live())
            return;
        [784, 659, 523].forEach((f, i) => {
            tone(f, 0.9, "sine", 0.22, { delay: i * 0.28, attack: 0.01 });
            tone(f * 2, 0.5, "sine", 0.05, { delay: i * 0.28, attack: 0.01 });
        });
    },
    horn() {
        if (!live())
            return;
        for (const d of [0, 0.55])
            for (const f of [311, 370, 466])
                tone(f, 0.45, "sawtooth", 0.06, { delay: d, attack: 0.03 });
        noise(2.8, 0.35, "lowpass", 90, { to: 260, attack: 1.4 });
    },
    roof() {
        if (!live())
            return;
        tone(150, 0.25, "square", 0.12, { to: 110 });
        noise(0.12, 0.2, "highpass", 3000);
    },
    surf() { if (!live())
        return; [659, 784, 988].forEach((f, i) => tone(f, 0.12, "square", 0.08, { delay: i * 0.07 })); },
    crash() {
        if (!live())
            return;
        noise(0.9, 0.6, "lowpass", 2400, { to: 120 });
        tone(80, 0.6, "sine", 0.5, { to: 35 });
        noise(0.4, 0.15, "highpass", 4000, { delay: 0.05 });
    },
    growl() {
        if (!live() || !ac)
            return;
        const t = ac.currentTime;
        const o = ac.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(95, t);
        o.frequency.linearRampToValueAtTime(70, t + 0.7);
        const lfo = ac.createOscillator();
        lfo.frequency.value = 22;
        const lg = ac.createGain();
        lg.gain.value = 0.5;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.35, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
        const am = ac.createGain();
        am.gain.value = 0.5;
        lfo.connect(lg);
        lg.connect(am.gain);
        const f = ac.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 700;
        f.Q.value = 4;
        o.connect(am);
        am.connect(f);
        f.connect(g);
        g.connect(sfxBus);
        o.start(t);
        lfo.start(t);
        o.stop(t + 0.8);
        lfo.stop(t + 0.8);
    },
    chomp() {
        if (!live())
            return;
        tone(220, 0.25, "sawtooth", 0.3, { to: 55 });
        noise(0.2, 0.4, "lowpass", 1200, { to: 200 });
        tone(110, 0.2, "square", 0.15, { delay: 0.22, to: 60 });
    },
    sad() { if (!live())
        return; [392, 370, 349, 294].forEach((f, i) => tone(f, i === 3 ? 0.7 : 0.3, "triangle", 0.22, { delay: 0.35 + i * 0.3 })); },
    record() { if (!live())
        return; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, "square", 0.08, { delay: 0.3 + i * 0.09 })); },
    flap() {
        if (!live())
            return;
        for (let i = 0; i < 6; i++)
            noise(0.05, 0.16, "bandpass", 900 + i * 120, { delay: i * 0.055, q: 2 });
        tone(520, 0.12, "sine", 0.06, { to: 440, delay: 0.05 });
    },
    splash() {
        if (!live())
            return;
        noise(0.45, 0.4, "bandpass", 2200, { to: 700, q: 0.8 });
        noise(0.25, 0.2, "highpass", 5000, { delay: 0.05 });
    },
    bulb() {
        if (!live())
            return;
        noise(0.08, 0.5, "highpass", 3500);
        tone(2400, 0.15, "square", 0.08, { to: 300 });
        for (let i = 0; i < 5; i++)
            noise(0.03, 0.15, "bandpass", 4000, { delay: 0.12 + i * 0.07 + Math.random() * 0.04, q: 3 });
    },
    lightsOn() { if (live())
        for (let i = 0; i < 3; i++)
            tone(120, 0.05, "square", 0.05, { delay: i * 0.09 }); },
    grunt() {
        if (!live())
            return;
        tone(160, 0.18, "sawtooth", 0.18, { to: 110 });
        noise(0.15, 0.15, "lowpass", 600, { delay: 0.02 });
    },
    roll() { if (live())
        noise(0.5, 0.18, "lowpass", 260, { attack: 0.05 }); },
    grab() {
        if (!live())
            return;
        noise(0.25, 0.35, "bandpass", 1200, { to: 300, q: 1 });
        tone(140, 0.2, "sine", 0.4, { to: 60, delay: 0.12 });
    },
    laugh() {
        if (!live())
            return;
        [210, 196, 185, 175, 165].forEach((f, i) => {
            tone(f, 0.13, "sawtooth", 0.16, { delay: i * 0.17, to: f * 0.85, attack: 0.02 });
            noise(0.1, 0.06, "bandpass", 900, { delay: i * 0.17, q: 3 });
        });
    },
    screech() { if (live()) {
        noise(1.0, 0.3, "bandpass", 3200, { to: 2400, q: 8 });
        tone(1800, 0.9, "sawtooth", 0.03, { to: 1500 });
    } },
    // 2. bölüm (Erciyes) ve bölüm geçişleri
    doors() {
        if (!live())
            return;
        tone(988, 0.18, "sine", 0.18);
        tone(784, 0.3, "sine", 0.18, { delay: 0.2 });
        noise(0.55, 0.3, "bandpass", 2600, { to: 900, q: 0.7, delay: 0.35 });
        noise(0.1, 0.25, "lowpass", 400, { delay: 0.9 });
    },
    depart() {
        if (!live())
            return;
        tone(110, 1.6, "sawtooth", 0.05, { to: 330, attack: 0.3 });
        noise(1.8, 0.3, "lowpass", 120, { to: 700, attack: 0.5 });
    },
    wind() {
        if (!live())
            return;
        noise(2.6, 0.4, "bandpass", 500, { to: 1400, q: 2.5, attack: 0.4 });
        noise(2.2, 0.25, "bandpass", 1100, { to: 450, q: 3, attack: 0.6, delay: 0.3 });
    },
    engine() {
        if (!live())
            return;
        for (const d of [0, 0.5])
            for (const f of [147, 175])
                tone(f, 0.4, "sawtooth", 0.08, { delay: d, attack: 0.03 });
        noise(2.8, 0.35, "lowpass", 70, { to: 200, attack: 1.2 });
        for (let i = 0; i < 10; i++)
            noise(0.05, 0.08, "bandpass", 300, { delay: 1 + i * 0.16, q: 2 });
    },
    swish() { if (live())
        noise(0.35, 0.22, "highpass", 2500, { to: 6000, attack: 0.08 }); }, // kayakçı
    fanfare() {
        if (!live())
            return;
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i > 4 ? 0.5 : 0.18, "square", 0.1, { delay: i * 0.13 }));
        [262, 330, 392].forEach((f) => tone(f, 1.2, "triangle", 0.12, { delay: 0.65 }));
    },
    slip() {
        if (!live())
            return;
        tone(1400, 1.1, "sine", 0.12, { to: 200 });
        noise(1.2, 0.25, "highpass", 2000, { to: 800, attack: 0.1 });
    },
    // 3. bölüm (Karadeniz)
    gull() {
        if (!live())
            return;
        for (let i = 0; i < 3; i++)
            tone(1300 - i * 60, 0.16, "sawtooth", 0.05, { to: 900, delay: i * 0.2, attack: 0.02 });
    },
    buzz() {
        if (!live())
            return;
        tone(220, 1.2, "sawtooth", 0.05, { to: 260, attack: 0.15 });
        tone(233, 1.2, "sawtooth", 0.04, { to: 210, attack: 0.2 });
    },
    flop() {
        if (!live())
            return;
        for (let i = 0; i < 4; i++)
            noise(0.04, 0.2, "bandpass", 1500, { delay: i * 0.09, q: 2 });
    },
    rain() {
        if (!live())
            return;
        noise(2.6, 0.22, "highpass", 3000, { attack: 0.5 });
        noise(2.4, 0.18, "lowpass", 400, { attack: 0.6 });
    },
    truck() {
        if (!live())
            return;
        for (const f of [262, 330]) {
            tone(f, 0.2, "square", 0.07);
            tone(f, 0.6, "square", 0.07, { delay: 0.3 });
        }
        noise(2.6, 0.3, "lowpass", 90, { to: 240, attack: 1.2 });
    },
    // 4–7. bölümler
    tram() {
        if (!live())
            return;
        for (let i = 0; i < 2; i++) {
            tone(1568, 0.5, "triangle", 0.12, { delay: i * 0.22 });
            tone(2093, 0.4, "sine", 0.05, { delay: i * 0.22 });
        }
        noise(2.4, 0.25, "lowpass", 160, { to: 400, attack: 1 });
    },
    ferry() {
        if (!live())
            return;
        tone(110, 1.2, "sawtooth", 0.09, { attack: 0.1 });
        tone(165, 1.2, "sawtooth", 0.06, { attack: 0.1 });
    },
    burner() {
        if (!live())
            return;
        noise(0.9, 0.35, "bandpass", 900, { attack: 0.05, q: 0.6 });
    },
    crack() {
        if (!live())
            return;
        noise(0.08, 0.6, "highpass", 2500);
        for (let i = 0; i < 5; i++)
            tone(1800 + Math.random() * 1600, 0.06, "triangle", 0.08, { delay: 0.05 + i * 0.045 });
    },
    heat() {
        if (!live())
            return;
        tone(440, 2.2, "sine", 0.05, { to: 470, attack: 0.6 });
        tone(660, 2.2, "sine", 0.03, { to: 620, attack: 0.8 });
    },
    bus() {
        if (!live())
            return;
        tone(311, 0.25, "square", 0.08);
        tone(370, 0.25, "square", 0.06);
        tone(311, 0.5, "square", 0.08, { delay: 0.32 });
        tone(370, 0.5, "square", 0.06, { delay: 0.32 });
        noise(2.6, 0.3, "lowpass", 110, { to: 260, attack: 1.2 });
    },
    door() {
        if (!live())
            return;
        tone(90, 0.25, "sine", 0.9, { to: 40 });
        noise(0.12, 0.5, "lowpass", 700);
    },
    // Dağınık için
    good() { if (live()) {
        tone(660, 0.08, "triangle", 0.22);
        tone(990, 0.14, "triangle", 0.2, { delay: 0.07 });
    } },
    bad() { if (live())
        tone(180, 0.28, "square", 0.14, { to: 110 }); },
    pop() { if (live())
        tone(500, 0.08, "sine", 0.2, { to: 900 }); },
};
// ---------- Kovalamaca müziği (8-bit, La minör) ----------
// 4 ölçü: Am – F – G – E. Her ölçüde 8 sekizlik nota. Paris yaklaştıkça hızlanır ve gerginleşir.
const LEAD = [
    [69, 72, 76, 72, 74, 72, 71, 69],
    [65, 69, 72, 69, 70, 69, 67, 65],
    [67, 71, 74, 71, 72, 74, 76, 74],
    [68, 71, 76, 71, 74, 72, 71, 68],
];
const LEAD_B = [
    [76, 0, 76, 74, 72, 0, 69, 0],
    [77, 0, 77, 76, 74, 0, 72, 0],
    [79, 0, 79, 77, 76, 74, 72, 71],
    [76, 0, 80, 0, 83, 0, 80, 0],
];
const ROOT = [45, 41, 43, 40];
// 2. bölüm: Re Hicaz (Kayseri / Anadolu havası) — Re Mi♭ Fa♯ Sol La Si♭ Do
const LEAD2 = [
    [62, 63, 66, 67, 69, 67, 66, 63],
    [67, 69, 70, 69, 67, 66, 63, 62],
    [72, 70, 69, 67, 69, 70, 72, 74],
    [74, 72, 70, 69, 67, 66, 63, 62],
];
const LEAD2_B = [
    [74, 0, 74, 72, 70, 0, 69, 0],
    [70, 0, 70, 69, 67, 0, 66, 0],
    [72, 0, 72, 70, 69, 67, 66, 63],
    [66, 0, 69, 0, 74, 0, 62, 0],
];
const ROOT2 = [38, 43, 36, 38];
// 3. bölüm: horon havası, kemençe gibi hızlı onaltılıklar (La Hüseyni)
const LEAD3 = [
    [69, 71, 72, 74, 72, 71, 69, 71, 72, 71, 69, 67, 69, 71, 69, 0],
    [67, 69, 71, 72, 71, 69, 67, 69, 71, 69, 67, 66, 67, 69, 67, 0],
    [69, 72, 74, 76, 74, 72, 74, 76, 77, 76, 74, 72, 74, 72, 71, 0],
    [72, 71, 69, 71, 72, 71, 69, 67, 69, 71, 72, 71, 69, 0, 69, 0],
];
const ROOT3 = [45, 43, 41, 45];
// 4. bölüm İstanbul: Re minör, eski İstanbul şarkısı tadında (akordeon gibi)
const LEAD4 = [
    [62, 65, 69, 68, 69, 0, 65, 62],
    [70, 69, 67, 65, 64, 0, 61, 0],
    [62, 64, 65, 67, 69, 70, 72, 70],
    [69, 67, 65, 64, 62, 0, 62, 0],
];
const LEAD4_B = [
    [74, 0, 72, 70, 69, 0, 70, 72],
    [70, 0, 69, 67, 65, 0, 64, 0],
    [65, 67, 69, 70, 72, 74, 76, 77],
    [76, 74, 73, 71, 73, 0, 74, 0],
];
const ROOT4 = [38, 43, 41, 45];
// 5. bölüm Kapadokya: La Uşşak, darbuka eşliğinde
const LEAD5 = [
    [69, 0, 70, 72, 74, 72, 70, 69],
    [67, 69, 70, 69, 67, 65, 67, 0],
    [72, 74, 76, 74, 72, 70, 72, 74],
    [70, 69, 67, 69, 70, 0, 69, 0],
];
const LEAD5_B = [
    [76, 0, 74, 72, 74, 0, 72, 70],
    [72, 0, 70, 69, 70, 0, 69, 67],
    [69, 70, 72, 74, 76, 77, 76, 74],
    [72, 70, 69, 70, 69, 0, 69, 0],
];
const ROOT5 = [45, 43, 48, 45];
// 6. bölüm Antep–Urfa: Mi Hicaz, zurna gibi tiz, davullu halay havası
const LEAD6 = [
    [76, 77, 80, 81, 80, 77, 76, 0, 76, 77, 80, 81, 83, 81, 80, 0],
    [81, 83, 84, 83, 81, 80, 77, 0, 80, 81, 80, 77, 76, 77, 76, 0],
    [76, 77, 80, 81, 83, 84, 86, 0, 84, 83, 81, 80, 81, 80, 77, 0],
    [80, 77, 76, 77, 80, 81, 80, 0, 77, 76, 74, 76, 76, 0, 76, 0],
];
const ROOT6 = [40, 45, 40, 40];
// Final (Ankara): ilk bölümün ezgisi, daha hızlı ve coşkulu
const LEAD7_B = [
    [81, 0, 81, 79, 77, 0, 76, 0],
    [77, 0, 77, 76, 74, 0, 72, 0],
    [79, 0, 79, 77, 76, 74, 72, 71],
    [76, 0, 80, 0, 83, 0, 88, 0],
];
// drum: 0 düz, 1 darbuka (düm-tek), 2 davul (halay), 3 coşkulu
const SONGS = [
    { a: LEAD, b: LEAD_B, root: ROOT, wave: "square", vol: 0.12, bpm: 132, drum: 0 },
    { a: LEAD2, b: LEAD2_B, root: ROOT2, wave: "square", vol: 0.12, bpm: 132, drum: 0 },
    { a: LEAD3, root: ROOT3, sixteen: true, wave: "sawtooth", vol: 0.07, bpm: 144, drum: 0 },
    { a: LEAD4, b: LEAD4_B, root: ROOT4, wave: "triangle", vol: 0.22, bpm: 126, drum: 0 },
    { a: LEAD5, b: LEAD5_B, root: ROOT5, wave: "square", vol: 0.09, bpm: 124, drum: 1 },
    { a: LEAD6, root: ROOT6, sixteen: true, wave: "sawtooth", vol: 0.065, bpm: 140, drum: 2 },
    { a: LEAD, b: LEAD7_B, root: ROOT, wave: "square", vol: 0.12, bpm: 146, drum: 3 },
];
let song = 0;
let musicOn = false, timer = 0, step = 0, nextT = 0, bpm = 132, intensity = 0;
function scheduleStep(s, t) {
    const bar = Math.floor(s / 16) % 4, pos = s % 16, loop = Math.floor(s / 64);
    const sixteenth = 60 / bpm / 4;
    const mb = musicBus;
    const d = Math.max(0, t - ac.currentTime);
    const S = SONGS[song] || SONGS[0];
    // Bas: sekizlik, kök + oktav
    if (pos % 2 === 0) {
        const n = S.root[bar] + (pos % 4 === 2 ? 12 : 0);
        tone(mtof(n), sixteenth * 1.8, "triangle", 0.5, { delay: d, bus: mb });
    }
    // Melodi: sekizlik (ya da onaltılık); her ikinci turda B melodisi
    const up = intensity > 0.75 ? 12 : 0;
    if (S.sixteen) {
        const mel = S.a[bar][pos];
        if (mel)
            tone(mtof(mel + up), sixteenth * 0.95, S.wave, S.vol, { delay: d, bus: mb });
    }
    else if (pos % 2 === 0) {
        const mel = (loop % 2 === 1 && S.b ? S.b : S.a)[bar][pos / 2];
        if (mel)
            tone(mtof(mel + up), sixteenth * 1.6, S.wave, S.vol, { delay: d, bus: mb });
    }
    if (S.drum === 1) {
        // darbuka: düm . tek tek düm . tek .
        if (pos === 0 || pos === 8)
            tone(110, 0.16, "sine", 0.8, { to: 55, delay: d, bus: mb });
        if (pos === 4 || pos === 6 || pos === 12 || (intensity > 0.5 && pos === 14))
            noise(0.05, 0.4, "bandpass", 3200, { delay: d, bus: mb, q: 2 });
        if (pos % 2 === 1 && intensity > 0.4)
            noise(0.03, 0.12, "highpass", 6000, { delay: d, bus: mb });
    }
    else if (S.drum === 2) {
        // davul: güm güm . güm, tokmak + çubuk
        if (pos === 0 || pos === 4 || pos === 10 || (intensity > 0.5 && pos === 14))
            tone(95, 0.2, "sine", 0.95, { to: 40, delay: d, bus: mb });
        if (pos === 6 || pos === 12)
            noise(0.05, 0.4, "bandpass", 2400, { delay: d, bus: mb, q: 1.5 });
        if (pos % 2 === 0)
            noise(0.03, 0.12, "highpass", 7000, { delay: d, bus: mb });
    }
    else {
        // Davul: kick 1 ve 3, trampet 2 ve 4, hi-hat sekizlik (gerginlikte onaltılık)
        if (pos === 0 || pos === 8 || ((intensity > 0.5 || S.drum === 3) && pos === 10))
            tone(130, 0.14, "sine", 0.8, { to: 45, delay: d, bus: mb });
        if (pos === 4 || pos === 12 || (S.drum === 3 && pos === 14))
            noise(0.12, 0.45, "bandpass", 1800, { delay: d, bus: mb, q: 0.8 });
        if (pos % 2 === 0 || intensity > 0.45 || S.drum === 3)
            noise(0.04, pos % 2 === 0 ? 0.22 : 0.12, "highpass", 7000, { delay: d, bus: mb });
    }
    // Paris yakınsa kalp atışı (çift vuruş)
    if (intensity > 0.5 && (pos === 0 || pos === 8)) {
        const v = 0.4 + intensity * 0.5;
        tone(62, 0.13, "sine", v, { to: 40, delay: d, bus: sfxBus });
        tone(58, 0.13, "sine", v * 0.7, { to: 38, delay: d + sixteenth * 1.3, bus: sfxBus });
    }
}
function pump() {
    if (!ac || !musicOn)
        return;
    if (ac.state !== "running" || muted) {
        nextT = ac.currentTime + 0.05;
        return;
    }
    if (nextT < ac.currentTime)
        nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.15) {
        scheduleStep(step, nextT);
        nextT += 60 / bpm / 4;
        step++;
    }
}
export const music = {
    /** variant: 0 metro, 1 Erciyes, 2 Karadeniz, 3 İstanbul, 4 Kapadokya, 5 Antep–Urfa, 6 Ankara finali */
    start(variant = 0) {
        ensure();
        song = variant;
        if (!ac)
            return;
        musicOn = true;
        step = 0;
        intensity = 0;
        bpm = 132;
        nextT = ac.currentTime + 0.1;
        if (!timer)
            timer = window.setInterval(pump, 30);
    },
    stop() {
        musicOn = false;
        if (timer) {
            clearInterval(timer);
            timer = 0;
        }
    },
    /** speed01: oyunun hızı (0–1), danger: Paris yakınlığı (0–1) */
    set(speed01, danger) {
        intensity = danger;
        bpm = (SONGS[song] || SONGS[0]).bpm + speed01 * 22 + danger * 12;
        if (ac)
            musicFilter.frequency.setTargetAtTime(1800 + danger * 3500, ac.currentTime, 0.2);
    },
};
/** Yalnızca testler için: ses bağlamının durumu ve müzik çalıyor mu. */
export function debugState() { return { state: ac ? ac.state : "yok", muted, musicOn, bpm: Math.round(bpm), step, song }; }
