import type { Dir } from './text';

export type Layout = 'list' | 'tabs';
export type Theme = 'system' | 'light' | 'dark';
export type Font = 'sans' | 'serif' | 'mono';
export type Width = 'narrow' | 'wide';

export interface Settings {
  layout: Layout;
  theme: Theme;
  font: Font;
  size: number;
  width: Width;
  spellcheck: boolean;
  sidebarOpen: boolean;
  /** Direction of the last line written, used for a blank note's caret. */
  lastDir: Dir;
}

const KEY = 'scratchpad:settings';
export const SIZE_MIN = 13;
export const SIZE_MAX = 26;

function defaults(): Settings {
  const hebrew = (navigator.languages ?? [navigator.language]).some((l) => /^(he|iw|ar|fa|ur)\b/i.test(l));
  return {
    layout: 'list',
    theme: 'system',
    font: 'sans',
    size: 17,
    width: 'narrow',
    spellcheck: false,
    sidebarOpen: true,
    lastDir: hebrew ? 'rtl' : 'ltr',
  };
}

function load(): Settings {
  const base = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { ...base, ...saved };
  } catch {
    return base;
  }
}

export const settings: Settings = $state(load());

$effect.root(() => {
  $effect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
  });
  $effect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    root.dataset.font = settings.font;
    root.dataset.width = settings.width;
    root.style.setProperty('--editor-size', `${settings.size}px`);
  });
});

// Keep settings in step when another window changes them.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  try {
    Object.assign(settings, JSON.parse(e.newValue));
  } catch {
    /* ignore */
  }
});
