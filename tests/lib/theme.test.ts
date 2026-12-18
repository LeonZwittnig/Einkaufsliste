import { describe, expect, it } from 'vitest';
import { ACCENTS, DEFAULT_THEME, accentById, onAccent, parseTheme } from '../../src/lib/theme';

describe('parseTheme', () => {
  it('liefert den Standard bei fehlenden oder kaputten Daten', () => {
    expect(parseTheme(null)).toEqual(DEFAULT_THEME);
    expect(parseTheme('{kaputt')).toEqual(DEFAULT_THEME);
  });
  it('übernimmt gültige Werte', () => {
    expect(parseTheme('{"accent":"aqua","mode":"light"}')).toEqual({ accent: 'aqua', mode: 'light' });
  });
  it('ersetzt unbekannte Werte einzeln', () => {
    expect(parseTheme('{"accent":"neon","mode":"dark"}')).toEqual({ accent: DEFAULT_THEME.accent, mode: 'dark' });
    expect(parseTheme('{"accent":"mocha","mode":"bunt"}')).toEqual({ accent: 'mocha', mode: DEFAULT_THEME.mode });
  });
});

describe('Akzentfarben', () => {
  it('haben eindeutige IDs', () => {
    expect(new Set(ACCENTS.map((a) => a.id)).size).toBe(ACCENTS.length);
  });
  it('fallen bei unbekannter ID auf die erste Farbe zurück', () => {
    expect(accentById('gibtsnicht')).toBe(ACCENTS[0]);
  });
  it('wählen die Schriftfarbe mit mehr Kontrast', () => {
    expect(onAccent('#000000')).toBe('#ffffff');
    expect(onAccent('#ffffff')).toBe('#111111');
    expect(onAccent(accentById('butter').value)).toBe('#111111');
  });
});
