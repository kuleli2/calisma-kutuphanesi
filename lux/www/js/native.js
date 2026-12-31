// Android köprüsü (LuxNative). Tarayıcıda açılırsa zararsız yedeklere düşer,
// böylece arayüz bilgisayarda da denenebilir (bildirimler yalnız telefonda çalışır).

const N = typeof window !== 'undefined' && window.LuxNative ? window.LuxNative : null;
export const isNative = !!N;

const safe = (fn, fallback) => { try { return fn(); } catch (e) { console.warn(e); return fallback; } };

export const native = {
  sync: (entries) => (N ? safe(() => JSON.parse(N.sync(JSON.stringify(entries)) || '{}'), {}) : {}),
  upsert: (entry) => (N ? safe(() => Number(N.upsert(JSON.stringify(entry))) || null, null) : null),
  remove: (id) => N && safe(() => N.remove(id)),
  events: () => (N ? safe(() => JSON.parse(N.events() || '[]'), []) : []),
  dismiss: (id) => N && safe(() => N.dismiss(id)),
  status: () => (N ? safe(() => JSON.parse(N.status()), null) : null),
  openSetting: (w) => N && safe(() => N.openSetting(w)),
  setTheme: (t) => N && safe(() => N.setTheme(t)),
  vibrate: (ms) => (N ? safe(() => N.vibrate(ms)) : navigator.vibrate && navigator.vibrate(ms)),
  saveBackup: (json) => N && safe(() => N.saveBackup(json)),
  loadBackup: () => (N ? safe(() => N.loadBackup(), '') : ''),
  share: (text, title) => {
    if (N) return safe(() => N.share(text, title));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = 'lux-yedek.json'; a.click();
  },
  // Yalnız kullanıcı düğmeye basınca okunur. { text } ya da { secret: true } (şifre yöneticisinden kopyalanmış)
  clip: async () => {
    if (N) return safe(() => JSON.parse(N.clip()), { text: '' });
    try { return { text: await navigator.clipboard.readText() }; } catch { return { text: '' }; }
  },
  // Aktarım metni: telefonda paylaş menüsü (WhatsApp…), bilgisayarda panoya kopyala
  shareText: async (text, title) => {
    if (N) return safe(() => N.shareText(text, title));
    if (navigator.share) { try { await navigator.share({ text, title }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
    return native.copy(text, title);
  },
  copy: async (text, label) => {
    if (N) { safe(() => N.copy(text, label)); return 'copied'; }
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'fail'; }
  },
  leave: (msg) => N && safe(() => N.leave(msg || '')),
  version: () => (N ? safe(() => N.version(), '') : 'tarayıcı'),
};

// ---- Ses: telefonda Android'in kendi tanıyıcısı; tarayıcıda Web Speech varsa o ----
let webRec = null;
export const voice = {
  available() {
    if (N) return true;
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  },
  start(onEvent) {
    voice._cb = onEvent;
    if (N) return safe(() => N.startVoice());
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { onEvent('error', 'unavailable'); return; }
    webRec = new R();
    webRec.lang = 'tr-TR'; webRec.interimResults = true; webRec.continuous = false;
    webRec.onstart = () => onEvent('start', '');
    webRec.onresult = (e) => {
      let txt = '', fin = false;
      for (const r of e.results) { txt += r[0].transcript; fin = fin || r.isFinal; }
      onEvent(fin ? 'final' : 'partial', txt);
    };
    webRec.onerror = (e) => onEvent('error', e.error === 'not-allowed' ? 'permission' : e.error);
    webRec.onend = () => onEvent('end', '');
    webRec.start();
  },
  stop() { if (N) safe(() => N.stopVoice()); else webRec && webRec.stop(); },
  cancel() { voice._cb = null; if (N) safe(() => N.cancelVoice()); else webRec && webRec.abort(); },
  _cb: null,
};
