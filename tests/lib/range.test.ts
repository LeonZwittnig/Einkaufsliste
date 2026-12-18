import { describe, expect, it } from 'vitest';
import { MONTH_NAMES, nextSelection } from '../../src/lib/range';
import { checkStoreName } from '../../src/lib/stores';

describe('nextSelection', () => {
  it('erster Tipp = Von', () => {
    expect(nextSelection({}, '2026-12-17')).toEqual({ from: '2026-12-17' });
  });
  it('zweiter Tipp nach Von = Bis', () => {
    expect(nextSelection({ from: '2026-12-17' }, '2026-12-20')).toEqual({ from: '2026-12-17', to: '2026-12-20' });
  });
  it('gleicher Tag = Bis (ein Tag)', () => {
    expect(nextSelection({ from: '2026-12-17' }, '2026-12-17')).toEqual({ from: '2026-12-17', to: '2026-12-17' });
  });
  it('zweiter Tipp vor Von = neues Von', () => {
    expect(nextSelection({ from: '2026-12-17' }, '2026-12-10')).toEqual({ from: '2026-12-10' });
  });
  it('Tipp nach vollständigem Bereich startet neues Von', () => {
    expect(nextSelection({ from: '2026-12-17', to: '2026-12-20' }, '2026-12-25')).toEqual({ from: '2026-12-25' });
    expect(nextSelection({ from: '2026-12-17', to: '2026-12-20' }, '2026-12-18')).toEqual({ from: '2026-12-18' });
  });
  it('Jahreswechsel', () => {
    expect(nextSelection({ from: '2026-12-30' }, '2027-01-03')).toEqual({ from: '2026-12-30', to: '2027-01-03' });
    expect(nextSelection({ from: '2027-01-02' }, '2026-12-31')).toEqual({ from: '2026-12-31' });
  });
  it('Monatsnamen', () => {
    expect(MONTH_NAMES).toHaveLength(12);
    expect(MONTH_NAMES[0]).toBe('Januar');
    expect(MONTH_NAMES[11]).toBe('Dezember');
  });
});

describe('checkStoreName', () => {
  const stores = ['Billa', 'Spar'];
  it('leer abgelehnt', () => {
    expect(checkStoreName('  ', stores)).toBe('Name fehlt');
  });
  it('Duplikat ohne Groß-/Kleinschreibung und getrimmt', () => {
    expect(checkStoreName(' billa ', stores)).toBe('Gibt es schon');
  });
  it('neuer Name ok', () => {
    expect(checkStoreName('Hofer', stores)).toBeNull();
  });
  it('Umbenennen: eigener Name erlaubt (auch andere Schreibweise), fremder nicht', () => {
    expect(checkStoreName('BILLA', stores, 'Billa')).toBeNull();
    expect(checkStoreName('spar', stores, 'Billa')).toBe('Gibt es schon');
  });
});
