import { describe, expect, it } from 'vitest';
import { diffItemPatch } from '../../src/lib/itemdiff';

const base = { product: 'Milch', store: 'Billa', quantity: '2 l', validFrom: '2026-12-17', validTo: '2026-12-23' };

describe('diffItemPatch', () => {
  it('leer, wenn nichts geändert ist', () => {
    expect(diffItemPatch(base, { ...base })).toEqual({});
  });
  it('nur geänderte Felder', () => {
    expect(diffItemPatch(base, { ...base, quantity: '3 l' })).toEqual({ quantity: '3 l' });
  });
  it('gelöschtes Feld bleibt als Schlüssel mit undefined', () => {
    const p = diffItemPatch(base, { ...base, store: undefined });
    expect('store' in p).toBe(true);
    expect(p.store).toBeUndefined();
  });
  it('neues Feld wird gesendet', () => {
    expect(diffItemPatch(base, { ...base, note: 'bio' })).toEqual({ note: 'bio' });
  });
  it('Von/Bis als Einheit: ändert sich eines, kommen beide', () => {
    expect(diffItemPatch(base, { ...base, validTo: '2026-12-24' })).toEqual({
      validFrom: '2026-12-17',
      validTo: '2026-12-24',
    });
  });
  it('Gültigkeit entfernen sendet beide als undefined', () => {
    const p = diffItemPatch(base, { ...base, validFrom: undefined, validTo: undefined });
    expect(Object.keys(p).sort()).toEqual(['validFrom', 'validTo']);
  });
});
