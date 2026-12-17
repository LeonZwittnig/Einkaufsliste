import { describe, it, expect } from 'vitest';
import {
  formatDay, formatRange, quickRange, validity, startHint, todayIso, monthGrid, parseIso, toIso,
} from '../../src/lib/dates';

describe('dates', () => {
  it('formats days', () => {
    expect(formatDay('2026-12-16')).toBe('Mi, 16.12.');
    expect(formatDay('2027-01-03')).toBe('So, 03.01.');
  });
  it('formats ranges', () => {
    expect(formatRange('2026-12-16', '2026-12-18')).toBe('Mi, 16.12. – Fr, 18.12.');
    expect(formatRange()).toBe('');
    expect(formatRange('2026-12-16')).toBe('Mi, 16.12.');
    expect(formatRange(undefined, '2026-12-18')).toBe('Fr, 18.12.');
  });
  it('quickRange', () => {
    expect(quickRange('thu-wed', '2026-12-17')).toEqual({ from: '2026-12-17', to: '2026-12-23' });
    expect(quickRange('fri-sat', '2026-12-17')).toEqual({ from: '2026-12-18', to: '2026-12-19' });
    expect(quickRange('thu-sat', '2026-12-17')).toEqual({ from: '2026-12-17', to: '2026-12-19' });
    expect(quickRange('thu-wed', '2026-12-21')).toEqual({ from: '2026-12-17', to: '2026-12-23' });
    expect(quickRange('fri-sat', '2026-12-21')).toEqual({ from: '2026-12-25', to: '2026-12-26' });
    expect(quickRange('thu-sat', '2026-12-21')).toEqual({ from: '2026-12-24', to: '2026-12-26' });
    expect(quickRange('fri-sat', '2026-12-19')).toEqual({ from: '2026-12-18', to: '2026-12-19' });
    expect(quickRange('thu-wed', '2026-12-30')).toEqual({ from: '2026-12-24', to: '2026-12-30' });
    expect(quickRange('thu-wed', '2026-12-31')).toEqual({ from: '2026-12-31', to: '2027-01-06' });
  });
  it('validity', () => {
    expect(validity(undefined, undefined, '2026-12-17')).toBe('none');
    expect(validity('2026-12-10', '2026-12-16', '2026-12-17')).toBe('expired');
    expect(validity('2026-12-17', '2026-12-17', '2026-12-17')).toBe('active');
    expect(validity('2026-12-18', '2026-12-19', '2026-12-17')).toBe('upcoming');
  });
  it('startHint', () => {
    expect(startHint('2026-12-18', '2026-12-17')).toBe('ab Fr');
    expect(startHint('2026-12-23', '2026-12-17')).toBe('ab Mi');
    expect(startHint('2026-12-28', '2026-12-17')).toBe('ab 28.12.');
  });
  it('todayIso / parse / toIso', () => {
    expect(todayIso(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
    expect(toIso(parseIso('2026-12-16'))).toBe('2026-12-16');
    expect(parseIso('2026-12-16').getDay()).toBe(3);
  });
  it('monthGrid', () => {
    const g = monthGrid(2026, 11);
    expect(g[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(g[g.length - 1]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });
});
