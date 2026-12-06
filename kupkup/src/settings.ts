/** Persistent user settings (localStorage). */
export interface Settings {
  viewDistance: number;
  sensitivity: number;
  volume: number;
  muted: boolean;
  music: boolean;
  leftHanded: boolean;
  candyRain: boolean;
  showFps: boolean;
  autoResolution: boolean;
  playerName: string;
  playerColor: string;
}

const KEY = 'kupkup.settings.v1';
export const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

export function defaultSettings(): Settings {
  return {
    viewDistance: isTouch ? 4 : 8,
    sensitivity: 1,
    volume: 0.8,
    muted: false,
    music: true,
    leftHanded: false,
    candyRain: true,
    showFps: false,
    autoResolution: true,
    playerName: 'Kaşif',
    playerColor: '#ff6b6b',
  };
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return defaultSettings();
}

export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
