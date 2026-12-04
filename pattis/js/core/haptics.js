// Titreşim: tek yerden, kullanıcı kapatabilir (mok_titresim = "0").
// Android Chrome destekler; iPhone (Safari) titreşimi hiç desteklemez, orada sessizce hiçbir şey olmaz.
import { KEYS, getStr, setStr } from "./storage.js";
let on = getStr(KEYS.vibration) !== "0";
export function supported() { return typeof navigator !== "undefined" && typeof navigator.vibrate === "function"; }
export function isOn() { return on; }
export function setOn(v) {
    on = v;
    setStr(KEYS.vibration, v ? "1" : "0");
    if (!v)
        buzz(0, true);
}
/** ms ya da desen ([titre, bekle, titre, ...]) */
export function buzz(p, force = false) {
    if (!on && !force)
        return;
    try {
        if (supported())
            navigator.vibrate(p);
    }
    catch { /* yok say */ }
}
/** Oyunlarda kullanılan hazır desenler */
export const haptic = {
    tap: () => buzz(12),
    hit: () => buzz(60),
    bump: () => buzz([30, 40, 30]),
    roof: () => buzz(25),
    trainWarn: () => buzz([90, 70, 90, 70, 90]),
    crash: () => buzz([120, 60, 350]),
    caught: () => buzz([200, 80, 200]),
    station: () => buzz(18),
    good: () => buzz(10),
    bad: () => buzz(45),
    combo: () => buzz([20, 30, 20]),
};
