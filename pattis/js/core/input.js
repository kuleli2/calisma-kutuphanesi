// Tek girdi katmanı: canvas üzerindeki pointer olayları + klavye, yalnızca aktif oyuna iletilir.
import { view } from "./scale.js";
let canvasEl = null;
let pointerH = null;
let keyH = null;
export function initInput(canvas) {
    canvasEl = canvas;
    const route = (e) => {
        if (e.type === "pointerdown") {
            e.preventDefault();
            try {
                canvas.setPointerCapture(e.pointerId);
            }
            catch { /* yok say */ }
        }
        if (pointerH)
            pointerH(e);
    };
    for (const t of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
        canvas.addEventListener(t, route, { passive: false });
    }
    window.addEventListener("keydown", (e) => {
        if (!keyH)
            return;
        if (e.code === "Space" || e.code === "ArrowUp")
            e.preventDefault();
        keyH(e.code);
    });
    document.addEventListener("contextmenu", (e) => e.preventDefault());
}
export function setHandlers(p, k) {
    pointerH = p;
    keyH = k;
}
export function toWorld(e, k = 1) {
    const r = canvasEl ? canvasEl.getBoundingClientRect() : { left: 0, top: 0 };
    return { x: (e.clientX - r.left) / view.scale / k, y: (e.clientY - r.top) / view.scale / k };
}
