/** Menu screens (DOM overlays). They only call callbacks; no game logic here. */
import { BLOCKS, PANEL_BLOCKS, blockDef } from '../world/blocks';
import type { WorldMeta } from '../save/serialize';
import type { Settings } from '../settings';
import { h, clear } from './dom';
import { blockIcon } from './icons';
import { drawLogo } from './logo';

let layer: HTMLElement;

export function initMenus(parent: HTMLElement) {
  layer = h('div', { id: 'menus' });
  parent.appendChild(layer);
}

export function closeAll() {
  clear(layer);
}

function screen(dim: boolean, ...children: HTMLElement[]): HTMLElement {
  const s = h('div', { class: 'screen' + (dim ? ' dim' : '') }, ...children);
  s.addEventListener('pointerdown', (e) => e.stopPropagation());
  layer.appendChild(s);
  return s;
}

function btn(label: string, cls: string, onClick: () => void, disabled = false) {
  return h('button', { class: 'btn ' + cls, onclick: () => onClick(), disabled }, label);
}

// ---------- Main menu ----------
export interface MainMenuActions {
  continue: (() => void) | null;
  newWorld(): void;
  worlds(): void;
  settings(): void;
  together(): void;
}

export function showMainMenu(a: MainMenuActions, version: string) {
  closeAll();
  const together = h('button', { class: 'btn', onclick: () => a.together() }, '👫 Birlikte Oyna', h('span', { class: 'tag' }, 'Yakında!'));
  screen(false,
    h('div', { class: 'main-menu screen', style: 'position:static;padding:0' },
      drawLogo(window.innerWidth < 700 || window.innerHeight < 450 ? 9 : 13),
      h('div', { class: 'buttons' },
        btn('▶ Devam Et', 'primary', () => a.continue?.(), !a.continue),
        btn('✨ Yeni Dünya', 'green', a.newWorld),
        btn('🌍 Dünyalarım', 'blue', a.worlds),
        btn('⚙️ Ayarlar', '', a.settings),
      ),
      together,
      h('div', { class: 'version' }, 'KüpKüp ' + version),
    ),
  );
}

// ---------- New world ----------
export function showNewWorld(onCreate: (name: string, seed: string) => void, onBack: () => void, defaultName: string) {
  closeAll();
  const name = h('input', { type: 'text', value: defaultName, maxlength: 32, placeholder: 'Dünyamın adı' });
  const seed = h('input', { type: 'text', value: '', maxlength: 40, placeholder: 'Boş bırakırsan rastgele olur' });
  screen(true,
    h('div', { class: 'panel stack', style: 'max-width:520px' },
      h('h2', {}, '✨ Yeni Dünya'),
      h('label', { class: 'field' }, 'Ad', name),
      h('label', { class: 'field' }, 'Tohum (isteğe bağlı)', seed),
      h('div', { class: 'muted' }, 'Aynı tohum her cihazda aynı dünyayı yapar.'),
      h('div', { class: 'row' },
        btn('Geri', '', onBack),
        btn('Oluştur!', 'green', () => onCreate(name.value.trim() || defaultName, seed.value.trim())),
      ),
    ),
  );
}

// ---------- Worlds list ----------
export interface WorldsActions {
  play(id: string): void;
  rename(id: string, current: string): void;
  copy(id: string, current: string): void;
  remove(id: string, name: string): void;
  exportFile(id: string): void;
  importFile(file: File): void;
  back(): void;
}

export function showWorlds(list: WorldMeta[], a: WorldsActions) {
  closeAll();
  const file = h('input', { type: 'file', accept: '.kupkup,application/octet-stream,application/gzip,application/json', style: 'display:none' });
  file.addEventListener('change', () => { if (file.files?.[0]) a.importFile(file.files[0]); });
  const items = list.map((w) => h('div', { class: 'world-card' },
    w.thumb ? h('img', { src: w.thumb, alt: '' }) : h('div', { class: 'thumb' }),
    h('div', { class: 'info' },
      h('div', { class: 'name' }, w.name),
      h('div', { class: 'sub' }, `${new Date(w.updated).toLocaleDateString('tr-TR')} · ${w.blocksChanged} blok değişti · tohum: ${w.seed}`),
    ),
    h('div', { class: 'acts' },
      btn('▶', 'green small', () => a.play(w.id)),
      btn('✏️', 'small', () => a.rename(w.id, w.name)),
      btn('📄', 'small', () => a.copy(w.id, w.name)),
      btn('📤', 'small', () => a.exportFile(w.id)),
      btn('🗑️', 'small', () => a.remove(w.id, w.name)),
    ),
  ));
  screen(true,
    h('div', { class: 'panel stack' },
      h('h2', {}, '🌍 Dünyalarım'),
      list.length ? h('div', { class: 'world-list' }, ...items) : h('div', { class: 'muted' }, 'Henüz dünyan yok. Hadi bir tane yap!'),
      h('div', { class: 'muted' }, '✏️ adını değiştir · 📄 kopyala · 📤 dosya olarak paylaş (.kupkup) · 🗑️ sil'),
      h('div', { class: 'row' },
        btn('Geri', '', a.back),
        btn('📥 Dosyadan Yükle', 'blue', () => file.click()),
        file,
      ),
    ),
  );
}

// ---------- Generic dialogs ----------
export function confirmDialog(text: string, yes: string, onYes: () => void, onNo: () => void) {
  const s = screen(true,
    h('div', { class: 'panel stack', style: 'max-width:440px' },
      h('h2', {}, text),
      h('div', { class: 'row' },
        btn('Vazgeç', '', () => { s.remove(); onNo(); }),
        btn(yes, 'primary', () => { s.remove(); onYes(); }),
      ),
    ),
  );
}

export function promptDialog(title: string, value: string, onOk: (v: string) => void, onCancel: () => void) {
  const input = h('input', { type: 'text', value, maxlength: 32 });
  const s = screen(true,
    h('div', { class: 'panel stack', style: 'max-width:440px' },
      h('h2', {}, title),
      h('label', { class: 'field' }, input),
      h('div', { class: 'row' },
        btn('Vazgeç', '', () => { s.remove(); onCancel(); }),
        btn('Tamam', 'green', () => { s.remove(); onOk(input.value.trim() || value); }),
      ),
    ),
  );
  setTimeout(() => input.focus(), 50);
}

// ---------- Settings ----------
function toggle(on: boolean, cb: (v: boolean) => void) {
  const t = h('button', { class: 'toggle' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false' });
  t.addEventListener('click', () => {
    const v = !t.classList.contains('on');
    t.classList.toggle('on', v);
    cb(v);
  });
  return t;
}

function slider(min: number, max: number, step: number, value: number, cb: (v: number) => void, fmt: (v: number) => string) {
  const out = h('span', { style: 'min-width:54px;text-align:right' }, fmt(value));
  const r = h('input', { type: 'range', min, max, step, value });
  r.addEventListener('input', () => { out.textContent = fmt(Number(r.value)); cb(Number(r.value)); });
  return [r, out];
}

export function showSettings(s: Settings, onChange: (s: Settings) => void, onBack: () => void, extra?: HTMLElement) {
  closeAll();
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => { s[k] = v; onChange(s); };
  const row = (label: string, ...ctrl: (HTMLElement | string)[]) => h('div', { class: 'setting' }, h('span', {}, label), h('span', { class: 'row', style: 'flex-wrap:nowrap;width:55%;justify-content:flex-end' }, ...ctrl));
  const nameInput = h('input', { type: 'text', value: s.playerName, maxlength: 16, style: 'font:inherit;font-size:18px;padding:8px 10px;border-radius:12px;border:3px solid #e3dccb;width:100%' });
  nameInput.addEventListener('change', () => set('playerName', nameInput.value.trim() || 'Kaşif'));
  const colors = ['#ff6b6b', '#4dabf7', '#51cf66', '#fcc419', '#cc5de8', '#ff922b'];
  const colorRow = h('span', { class: 'row', style: 'gap:6px;flex-wrap:nowrap' }, ...colors.map((c) => {
    const sw = h('button', { class: 'swatch' + (c === s.playerColor ? ' sel' : ''), style: `background:${c}` });
    sw.addEventListener('click', () => { colorRow.querySelectorAll('.swatch').forEach((x) => x.classList.remove('sel')); sw.classList.add('sel'); set('playerColor', c); });
    return sw;
  }));
  screen(true,
    h('div', { class: 'panel' },
      h('h2', {}, '⚙️ Ayarlar'),
      row('Görüş mesafesi', ...slider(2, 12, 1, s.viewDistance, (v) => set('viewDistance', v), (v) => v + ' parça')),
      row('Bakış hassasiyeti', ...slider(0.3, 2.5, 0.1, s.sensitivity, (v) => set('sensitivity', v), (v) => v.toFixed(1) + 'x')),
      row('Ses düzeyi', ...slider(0, 1, 0.05, s.volume, (v) => set('volume', v), (v) => Math.round(v * 100) + '%')),
      row('Sessiz', toggle(s.muted, (v) => set('muted', v))),
      row('Müzik', toggle(s.music, (v) => set('music', v))),
      row('Solak modu', toggle(s.leftHanded, (v) => set('leftHanded', v))),
      row('Şeker yağmuru', toggle(s.candyRain, (v) => set('candyRain', v))),
      row('FPS göstergesi', toggle(s.showFps, (v) => set('showFps', v))),
      row('Otomatik çözünürlük', toggle(s.autoResolution, (v) => set('autoResolution', v))),
      row('Oyuncu adı', nameInput),
      row('Oyuncu rengi', colorRow),
      extra ?? '',
      h('div', { class: 'row', style: 'margin-top:14px' }, btn('Tamam', 'green', onBack)),
    ),
  );
}

// ---------- Pause ----------
export interface PauseActions {
  resume(): void;
  timeMachine(): void;
  settings(): void;
  saveExit(): void;
}

export function showPause(a: PauseActions, worldName: string) {
  closeAll();
  screen(true,
    h('div', { class: 'panel stack', style: 'max-width:420px' },
      h('h2', {}, '⏸ ' + worldName),
      btn('▶ Devam', 'green', a.resume),
      btn('🎬 Zaman Makinesi', 'blue', a.timeMachine),
      btn('⚙️ Ayarlar', '', a.settings),
      btn('💾 Kaydet ve Çık', 'primary', a.saveExit),
    ),
  );
}

// ---------- Block panel ----------
export function showBlockPanel(selected: number, onPick: (id: number) => void, onClose: () => void) {
  closeAll();
  const special = new Set(BLOCKS.filter((b) => b.portal || b.key === 'balloon' || b.key === 'mushroom' || b.key === 'glow').map((b) => b.id));
  const cells = PANEL_BLOCKS.map((id) => {
    const c = h('div', { class: 'block-cell' + (id === selected ? ' sel' : '') + (special.has(id) ? ' special' : '') },
      h('img', { src: blockIcon(id, 64), alt: '' }),
      h('span', {}, blockDef(id).name),
    );
    c.addEventListener('click', () => onPick(id));
    return c;
  });
  const s = screen(true,
    h('div', { class: 'panel stack' },
      h('div', { class: 'row', style: 'justify-content:space-between' }, h('h2', { style: 'margin:0' }, '▦ Bloklar'), btn('✕', 'small', onClose)),
      h('div', { class: 'muted' }, 'Bir bloğa dokun: seçili yuvaya yerleşir. Pembe adlılar sürpriz bloklardır!'),
      h('div', { class: 'block-grid' }, ...cells),
    ),
  );
  s.addEventListener('click', (e) => { if (e.target === s) onClose(); });
}

// ---------- Loading ----------
export function showLoading(text: string) {
  closeAll();
  screen(true, h('div', { class: 'panel', style: 'max-width:380px;text-align:center' }, h('h2', { style: 'margin:0' }, text)));
}

// ---------- Time machine bar ----------
export interface TimeMachineUi {
  setProgress(p: number, i: number, n: number): void;
  setPlaying(p: boolean): void;
  remove(): void;
}

export function showTimeMachineBar(speeds: readonly number[], speed: number, onSpeed: (s: number) => void, onPlay: () => void, onRestart: () => void, onClose: () => void): TimeMachineUi {
  closeAll();
  const title = h('div', { class: 'tm-title' }, '🎬 Zaman Makinesi');
  const prog = h('div');
  const counter = h('span', { class: 'muted', style: 'min-width:70px;text-align:center' }, '');
  const play = btn('⏸', 'small', onPlay);
  const speedBtns = speeds.map((s) => {
    const b = btn(s + 'x', 'small speed' + (s === speed ? ' on' : ''), () => {
      speedBtns.forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      onSpeed(s);
    });
    return b;
  });
  const bar = h('div', { class: 'tm-bar' },
    play, btn('⏮', 'small', onRestart),
    h('div', { class: 'tm-progress' }, prog), counter,
    ...speedBtns,
    btn('✕', 'small primary', onClose),
  );
  bar.addEventListener('pointerdown', (e) => e.stopPropagation());
  layer.append(title, bar);
  return {
    setProgress(p, i, n) { prog.style.width = Math.round(p * 100) + '%'; counter.textContent = `${i}/${n}`; },
    setPlaying(p) { play.textContent = p ? '⏸' : '▶'; },
    remove() { title.remove(); bar.remove(); },
  };
}
