import './ui/style.css';
import { registerSW } from 'virtual:pwa-register';
import { Renderer } from './render/renderer';
import { Input } from './input/input';
import { Hud } from './ui/hud';
import { h, toast } from './ui/dom';
import * as menus from './ui/menus';
import { Game, type GameHost } from './game';
import { World } from './world/world';
import { randomSeedString } from './world/rng';
import { loadSettings, saveSettings, isTouch, type Settings } from './settings';
import { sound } from './audio/sound';
import { copyWorld, deleteWorld, listWorlds, loadWorld, renameWorld, saveWorld } from './save/db';
import { exportWorldFile, importWorldFile, newWorldId } from './save/serialize';
import { showInstallTip } from './ui/install';

const VERSION = '1.0.0';

const settings: Settings = loadSettings();
const app = document.getElementById('app')!;
const canvas = h('canvas', { id: 'game' });
const surface = h('div', { id: 'surface' });
app.append(canvas, surface);
const renderer = new Renderer(canvas);
const input = new Input(surface, canvas);
document.body.classList.toggle('touch', isTouch);
document.body.classList.toggle('touch-device', isTouch);
input.touchMode = isTouch;
app.appendChild(h('div', { class: 'rotate-hint' }, h('div', { class: 'phone' }), 'Telefonunu yan çevir, daha eğlenceli!'));

let game: Game | null = null;

const hud = new Hud(app, {
  slot: (i) => game?.selectSlot(i),
  panel: () => game?.openPanel(),
  pause: () => game?.pause(),
  undo: () => game?.undo(),
  redo: () => game?.redo(),
  mirror: () => game?.toggleMirror(),
  mirrorAxis: () => game?.switchMirrorAxis(),
  paintTool: () => game?.togglePaint(),
  paintColor: (i) => game?.setPaintColor(i),
  sizeMenu: () => hud.toggleSizeMenu(),
  size: (m) => game?.applySize(m),
  fly: () => game?.toggleFly(),
  jump: (d) => input.jumpPress(d),
  down: (d) => input.setDown(d),
});
hud.setTouch(isTouch);
menus.initMenus(app);

function applySettings() {
  input.sensitivity = settings.sensitivity;
  input.leftHanded = settings.leftHanded;
  document.body.classList.toggle('left-handed', settings.leftHanded);
  sound.volume = settings.volume;
  sound.muted = settings.muted;
  sound.music = settings.music;
  sound.apply();
  renderer.autoResolution = settings.autoResolution;
  game?.applySettings();
  if (!game) renderer.setViewDistance(Math.min(4, settings.viewDistance));
}
applySettings();

// Unlock audio + fullscreen on first interaction.
let fullscreenTried = false;
window.addEventListener('pointerdown', () => {
  sound.unlock();
  if (isTouch && game && !fullscreenTried) {
    fullscreenTried = true;
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    const p = el.requestFullscreen?.({ navigationUI: 'hide' }) ?? el.webkitRequestFullscreen?.();
    Promise.resolve(p).then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {});
  }
}, { capture: true });

// Block page zoom / scroll gestures.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest('.panel')) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
  const now = Date.now();
  if (now - lastTouchEnd < 300 && !(e.target as HTMLElement).closest('input,.panel,.btn,.hbtn,.slot,.swatch')) e.preventDefault();
  lastTouchEnd = now;
}, { passive: false });

input.onPointerLockChange = (locked) => {
  if (!locked && game && !game.paused && !isTouch) game.pause();
};

// ---------- Menu background: a slowly rotating island ----------
let menuWorld: World | null = null;
let menuAngle = 0;
function startMenuBackground() {
  menuWorld = new World('kupkup-menu');
  renderer.setWorld(menuWorld);
  renderer.setViewDistance(Math.min(4, settings.viewDistance));
}

const host: GameHost = {
  renderer, input, hud, settings,
  openSettings: (onBack) => openSettings(onBack),
  exitToMenu: () => { game?.dispose(); game = null; document.body.classList.remove('in-game'); showMain(); },
};

function openSettings(onBack: () => void) {
  menus.showSettings(settings, (s) => { saveSettings(s); applySettings(); }, onBack);
}

async function showMain() {
  if (!menuWorld) startMenuBackground();
  const last = localStorage.getItem('kupkup.last');
  const worlds = await listWorlds().catch(() => []);
  const lastExists = last && worlds.some((w) => w.id === last);
  const cont = lastExists ? () => playWorld(last!) : worlds[0] ? () => playWorld(worlds[0].id) : null;
  menus.showMainMenu({
    continue: cont,
    newWorld: () => menus.showNewWorld(createWorld, showMain, `Dünyam ${worlds.length + 1}`),
    worlds: showWorldList,
    settings: () => openSettings(showMain),
    together: () => toast('👫 Birlikte Oyna çok yakında! Oda koduyla arkadaşlarınla oynayabileceksin.', 3000),
  }, VERSION);
}

async function showWorldList() {
  const list = await listWorlds();
  menus.showWorlds(list, {
    play: (id) => playWorld(id),
    rename: (id, cur) => menus.promptDialog('Yeni ad', cur, async (v) => { await renameWorld(id, v); showWorldList(); }, showWorldList),
    copy: async (id, cur) => { await copyWorld(id, cur + ' (kopya)'); toast('📄 Kopyalandı'); showWorldList(); },
    remove: (id, name) => menus.confirmDialog(`"${name}" silinsin mi?`, '🗑️ Sil', async () => {
      await deleteWorld(id);
      if (localStorage.getItem('kupkup.last') === id) localStorage.removeItem('kupkup.last');
      showWorldList();
    }, showWorldList),
    exportFile: async (id) => {
      const data = await loadWorld(id);
      if (!data) return;
      const bytes = await exportWorldFile(data);
      const name = data.name.replace(/[^\p{L}\p{N}_-]+/gu, '-') + '.kupkup';
      const file = new File([bytes as BlobPart], name, { type: 'application/octet-stream' });
      const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
      if (isTouch && nav.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'KüpKüp dünyası: ' + data.name }); return; } catch { /* fall back to download */ }
      }
      const url = URL.createObjectURL(file);
      const a = h('a', { href: url, download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast('📤 Dosya indirildi: ' + name, 2500);
    },
    importFile: async (f) => {
      try {
        const data = await importWorldFile(new Uint8Array(await f.arrayBuffer()));
        data.id = newWorldId();
        data.updated = Date.now();
        await saveWorld(data);
        toast('📥 "' + data.name + '" yüklendi!');
      } catch (e) {
        toast('⚠️ ' + ((e as Error).message || 'Dosya açılamadı'), 3000);
      }
      showWorldList();
    },
    back: showMain,
  });
}

function enterGame(g: Game) {
  menuWorld = null;
  game = g;
  document.body.classList.add('in-game');
  menus.closeAll();
  input.requestLock();
}

async function playWorld(id: string) {
  menus.showLoading('Dünya yükleniyor…');
  const data = await loadWorld(id);
  if (!data) { toast('Dünya bulunamadı'); showMain(); return; }
  renderer.setWorld(null);
  enterGame(new Game(host, data));
}

function createWorld(name: string, seed: string) {
  menus.showLoading('Dünya oluşturuluyor…');
  renderer.setWorld(null);
  setTimeout(() => enterGame(new Game(host, null, { name, seed: seed || randomSeedString() })), 30);
}

// ---------- Main loop ----------
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (game) game.update(dt);
  else if (menuWorld) {
    menuAngle += dt * 0.08;
    const cam = renderer.camera;
    const sy = menuWorld.gen.column(0, 0).height;
    cam.position.set(Math.cos(menuAngle) * 34, Math.max(sy, 30) + 22, Math.sin(menuAngle) * 34);
    cam.lookAt(0, Math.max(sy, 30), 0);
    cam.updateMatrixWorld();
    renderer.render(dt, 0.22, false, 0, 0);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

showMain();
showInstallTip();

// ---------- PWA ----------
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  registerSW({ immediate: true, onOfflineReady: () => toast('✅ KüpKüp artık internetsiz de çalışır!', 2500) });
}

// Debug handle (handy for automated UI checks): window.kupkup.game
(window as unknown as { kupkup: unknown }).kupkup = { get game() { return game; }, renderer, input };
