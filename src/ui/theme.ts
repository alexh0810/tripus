import { useSyncExternalStore } from 'react';

// MapLibre and inline pin styles need literal hex; keep in sync with @theme in index.css.
// Player ring colours live in PLAYER_COLORS (src/model/types.ts).
export const C = {
  crimson: '#92140C',
  peach: '#FFCF99',
  cream: '#FFF8F0',
  navy: '#111D4A',
  ink: '#1E1E24',
  park: '#FFE9D1',
  water: '#D3D8E6',
  eat: '#92140C',
  pinIdle: '#8E8E99',
  ringIdle: '#E2D8CC',
  white: '#FFFFFF',
};

export type Palette = typeof C;

// Gold (peach) is only ever a fill behind ink; the trail stays red so it shows on snow.
export const CHRISTMAS: Palette = {
  crimson: '#B3261E',
  peach: '#F2C14E',
  cream: '#F4F1EA',
  navy: '#1F5A3D',
  ink: '#1E1E24',
  park: '#DDE8D8',
  water: '#D3E0EA',
  eat: '#B3261E',
  pinIdle: '#8E8E99',
  ringIdle: '#E4DCCB',
  white: '#FFFFFF',
};

export const THEMES = { classic: C, christmas: CHRISTMAS };
export type ThemeName = keyof typeof THEMES;

const KEY = 'tripus-theme';
const listeners = new Set<() => void>();
let current: ThemeName = savedTheme();

function savedTheme(): ThemeName {
  try { return localStorage.getItem(KEY) === 'christmas' ? 'christmas' : 'classic'; } catch { return 'classic'; }
}

export function applyTheme(name: ThemeName = current) {
  document.documentElement.dataset.theme = name;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[name].crimson);
}

export function setTheme(name: ThemeName) {
  current = name;
  try { localStorage.setItem(KEY, name); } catch { /* private mode: the choice lasts this visit only */ }
  applyTheme(name);
  listeners.forEach(l => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export const useTheme = (): [ThemeName, (name: ThemeName) => void] => [useSyncExternalStore(subscribe, () => current), setTheme];
export const usePalette = () => THEMES[useTheme()[0]];
