// Yalnızca yatay: dikeyde "Telefonu yan çevir" katmanı + kabuğa bildirim.
export function isPortrait() { return window.innerHeight > window.innerWidth; }
export function initOrientation(overlay, onChange) {
    let last = isPortrait();
    const apply = () => overlay.classList.toggle("gizli", !isPortrait());
    apply();
    const check = () => {
        apply();
        const p = isPortrait();
        if (p !== last) {
            last = p;
            onChange(p);
        }
    };
    window.addEventListener("resize", check);
    if (window.visualViewport)
        window.visualViewport.addEventListener("resize", check);
    window.addEventListener("orientationchange", () => setTimeout(check, 250));
}
let tried = false;
/** Dokunmatik cihazda tam ekran + yatay kilit dener; desteklenmezse sessizce geçer. */
export function tryLandscapeFullscreen() {
    if (tried && document.fullscreenElement)
        return;
    tried = true;
    if (!window.matchMedia || !window.matchMedia("(pointer: coarse)").matches)
        return;
    const lock = () => {
        try {
            const o = screen.orientation;
            if (o && o.lock)
                o.lock("landscape").catch(() => { });
        }
        catch { /* desteklenmiyor */ }
    };
    try {
        const el = document.documentElement;
        if (!document.fullscreenElement && el.requestFullscreen) {
            el.requestFullscreen({ navigationUI: "hide" }).then(lock).catch(() => { });
        }
        else
            lock();
    }
    catch { /* yok say */ }
}
