import { describe, expect, it } from 'vitest';
import { appendUnit } from '../../src/lib/quantity';

describe('appendUnit', () => {
  it('hängt Einheit an', () => {
    expect(appendUnit('2', 'Stk')).toBe('2 Stk');
    expect(appendUnit('1,5', 'l')).toBe('1,5 l');
  });
  it('leer → 1', () => {
    expect(appendUnit('', 'Pkg')).toBe('1 Pkg');
    expect(appendUnit('abc', 'g')).toBe('1 g');
  });
  it('ersetzt vorhandene Einheit', () => {
    expect(appendUnit('300 g', 'kg')).toBe('300 kg');
  });
});
