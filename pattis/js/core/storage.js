// localStorage sarmalayıcı: gizli mod / kota hatalarında oyun çökmez.
export const KEYS = {
    seenIntro: "mok_seen_intro",
    lastGame: "mok_last_game",
    sound: "mok_sound", // "0" = ses kapalı
    vibration: "mok_titresim", // "0" = titreşim kapalı
    cerezBest: "mok_cerez_best",
    dagitBest: "mok_dagit_best",
    dagitUnlocked: "mok_dagit_unlocked_level",
    cerezUnlocked: "mok_cerez_acik_bolum", // Metrodan Kaçış: açılmış en yüksek bölüm
    dagitLevelBest: (n) => `mok_dagit_lv${n}_best`,
};
export function getStr(key, def = null) {
    try {
        const v = localStorage.getItem(key);
        return v === null ? def : v;
    }
    catch {
        return def;
    }
}
export function setStr(key, value) {
    try {
        localStorage.setItem(key, value);
    }
    catch { /* yok say */ }
}
export function remove(key) {
    try {
        localStorage.removeItem(key);
    }
    catch { /* yok say */ }
}
export function getNum(key, def = 0) {
    const n = parseInt(getStr(key) || "", 10);
    return isFinite(n) ? n : def;
}
export function setNum(key, value) { setStr(key, String(Math.floor(value))); }
/**
 * Eski "Metrodan Kaçış" (ve ilk tasarımdaki "Çerez Kaçışı") anahtarlarını yenilerine taşır.
 * Tek seferlik ve idempotent: hedef doluysa üzerine yazmaz, eski anahtarları siler.
 */
export function migrateLegacy() {
    const oldBest = ["metrodan_kacis_best", "cerez_kacisi_best"];
    let found = false, maxOld = 0;
    for (const k of oldBest) {
        const v = getStr(k);
        if (v === null)
            continue;
        found = true;
        const n = parseInt(v, 10);
        if (isFinite(n) && n > maxOld)
            maxOld = n;
    }
    if (found) {
        if (getStr(KEYS.cerezBest) === null && maxOld > 0)
            setNum(KEYS.cerezBest, maxOld);
        for (const k of oldBest)
            remove(k);
    }
    const oldIntro = ["metrodan_kacis_seen_intro", "cerez_kacisi_seen_intro"];
    let introSeen = false;
    for (const k of oldIntro)
        if (getStr(k) !== null)
            introSeen = true;
    if (introSeen) {
        setStr(KEYS.seenIntro, "1");
        for (const k of oldIntro)
            remove(k);
    }
}
