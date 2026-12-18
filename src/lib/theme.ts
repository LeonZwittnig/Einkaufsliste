/**
 * App-Design: Akzentfarbe und Hell/Dunkel. Wird pro Gerät in localStorage gespeichert.
 * Die Farben folgen den Trendfarben 2026/27 (Pantone, WGSN/Coloro).
 */

export interface AccentColor {
  id: string;
  name: string;
  value: string;
}

export const ACCENTS: AccentColor[] = [
  { id: 'rose', name: 'Rosé', value: '#ec6f9a' },
  { id: 'aqua', name: 'Aqua Splash', value: '#3fbfb0' },
  { id: 'blue', name: 'Luminous Blue', value: '#5b7fff' },
  { id: 'lavender', name: 'Digital Lavender', value: '#a78bfa' },
  { id: 'coral', name: 'Apricot', value: '#f28c6b' },
  { id: 'butter', name: 'Butter', value: '#e3bd3c' },
  { id: 'matcha', name: 'Matcha', value: '#8dbb4f' },
  { id: 'mocha', name: 'Mocha Mousse', value: '#a47864' },
];

export type ThemeMode = 'system' | 'dark' | 'light';

export const MODE_LABELS: Record<ThemeMode, string> = {
  system: 'System',
  dark: 'Dunkel',
  light: 'Hell',
};

export interface Theme {
  accent: string;
  mode: ThemeMode;
}

export const DEFAULT_THEME: Theme = { accent: 'rose', mode: 'system' };

const KEY = 'theme';
const BG = { dark: '#0b0b0b', light: '#f4f4f6' };

const isMode = (v: unknown): v is ThemeMode => v === 'system' || v === 'dark' || v === 'light';

export function accentById(id: string): AccentColor {
  return ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
}

/** Liest gespeicherte Werte und ersetzt ungültige durch den Standard. */
export function parseTheme(raw: string | null): Theme {
  if (!raw) return DEFAULT_THEME;
  try {
    const v = JSON.parse(raw) as Partial<Theme>;
    return {
      accent: ACCENTS.some((a) => a.id === v.accent) ? (v.accent as string) : DEFAULT_THEME.accent,
      mode: isMode(v.mode) ? v.mode : DEFAULT_THEME.mode,
    };
  } catch {
    return DEFAULT_THEME;
  }
}

/** Relative Leuchtdichte nach WCAG für "#rrggbb". */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Schriftfarbe auf der Akzentfläche (Plus-Knopf, Haken): die mit mehr Kontrast. */
export function onAccent(hex: string): '#ffffff' | '#111111' {
  const l = luminance(hex);
  return contrast(l, 1) >= contrast(l, luminance('#111111')) ? '#ffffff' : '#111111';
}

let current: Theme = DEFAULT_THEME;
const listeners = new Set<() => void>();

export function loadTheme(): Theme {
  try {
    current = parseTheme(localStorage.getItem(KEY));
  } catch {
    current = DEFAULT_THEME;
  }
  return current;
}

export const getTheme = (): Theme => current;

export function subscribeTheme(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setTheme(t: Theme): void {
  current = t;
  try {
    localStorage.setItem(KEY, JSON.stringify(t));
  } catch {
    /* ignore */
  }
  applyTheme(t);
  listeners.forEach((fn) => fn());
}

function isDark(mode: ThemeMode): boolean {
  if (mode !== 'system') return mode === 'dark';
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Setzt CSS-Variablen und die Farbe der Statusleiste. */
export function applyTheme(t: Theme): void {
  const root = document.documentElement;
  const accent = accentById(t.accent).value;
  root.dataset.mode = t.mode;
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--on-accent', onAccent(accent));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark(t.mode) ? BG.dark : BG.light);
}

/** Beim Start aufrufen: lädt das Design und folgt bei "System" dem Wechsel von Hell/Dunkel. */
export function initTheme(): void {
  applyTheme(loadTheme());
  if (typeof matchMedia === 'function') {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(current));
  }
}
