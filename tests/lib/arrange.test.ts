import { describe, it, expect } from 'vitest';
import { arrangeItems, storesInUse } from '../../src/lib/arrange';
import type { Item } from '../../src/lib/types';

function item(id: string, createdAt: number, partial: Partial<Item> = {}): Item {
  return { id, product: id, starred: false, checked: false, createdAt, ...partial };
}
const ids = (items: Item[]) => items.map((i) => i.id);

describe('arrangeItems', () => {
  it('order: newest first, starred pinned on top', () => {
    const a = item('a', 1), b = item('b', 2, { starred: true }), c = item('c', 3);
    const r = arrangeItems([a, b, c], 'order', null);
    expect(r.open).toEqual([{ title: null, items: [b, c, a] }]);
  });
  it('order: unstarring returns to original place', () => {
    const r = arrangeItems([item('a', 1), item('b', 2), item('c', 3)], 'order', null);
    expect(ids(r.open[0].items)).toEqual(['c', 'b', 'a']);
  });
  it('done is separate, newest checkedAt first, missing checkedAt last', () => {
    const r = arrangeItems(
      [
        item('a', 1, { checked: true, checkedAt: 5 }),
        item('d', 4, { checked: true, checkedAt: 9 }),
        item('e', 5, { checked: true }),
      ],
      'order',
      null,
    );
    expect(ids(r.done)).toEqual(['d', 'a', 'e']);
    expect(r.open).toEqual([]);
  });
  it('expiry: earliest validTo first, none last, across year change', () => {
    const r = arrangeItems(
      [item('x', 1, { validTo: '2027-01-02' }), item('y', 2), item('z', 3, { validTo: '2026-12-31' })],
      'expiry',
      null,
    );
    expect(ids(r.open[0].items)).toEqual(['z', 'x', 'y']);
  });
  it('expiry: ties by createdAt desc', () => {
    const r = arrangeItems(
      [item('a', 1, { validTo: '2026-12-20' }), item('b', 2, { validTo: '2026-12-20' }), item('c', 3)],
      'expiry',
      null,
    );
    expect(ids(r.open[0].items)).toEqual(['b', 'a', 'c']);
  });
  it('expiry: starred first, then expiry order', () => {
    const r = arrangeItems(
      [
        item('a', 1, { validTo: '2026-12-20' }),
        item('b', 2, { validTo: '2026-12-25', starred: true }),
        item('c', 3, { starred: true }),
      ],
      'expiry',
      null,
    );
    expect(ids(r.open[0].items)).toEqual(['b', 'c', 'a']);
  });
  it('store: alphabetical sections, "Ohne Geschäft" last, starred first in group', () => {
    const r = arrangeItems(
      [
        item('s1', 1, { store: 'Spar' }),
        item('h1', 2, { store: 'Hofer' }),
        item('s2', 3, { store: 'Spar', starred: true }),
        item('n', 4),
      ],
      'store',
      null,
    );
    expect(r.open.map((s) => s.title)).toEqual(['Hofer', 'Spar', 'Ohne Geschäft']);
    expect(ids(r.open[1].items)).toEqual(['s2', 's1']);
  });
  it('store: omits empty sections (only open items count)', () => {
    const r = arrangeItems(
      [item('a', 1, { store: 'Lidl', checked: true, checkedAt: 1 }), item('b', 2, { store: 'Spar' })],
      'store',
      null,
    );
    expect(r.open.map((s) => s.title)).toEqual(['Spar']);
  });
  it('filter applies to open and done', () => {
    const r = arrangeItems(
      [item('s1', 1, { store: 'Spar' }), item('h1', 2, { store: 'Hofer', checked: true, checkedAt: 1 })],
      'order',
      'Spar',
    );
    expect(ids(r.open[0].items)).toEqual(['s1']);
    expect(r.done).toEqual([]);
  });
  it('empty list', () => {
    expect(arrangeItems([], 'store', null)).toEqual({ open: [], done: [] });
    expect(arrangeItems([], 'order', null)).toEqual({ open: [], done: [] });
  });
});

describe('storesInUse', () => {
  it('distinct, alphabetical, open only', () => {
    expect(
      storesInUse([
        item('s1', 1, { store: 'Spar' }),
        item('h1', 2, { store: 'Hofer' }),
        item('h2', 3, { store: 'Hofer' }),
        item('l', 4, { store: 'Lidl', checked: true }),
        item('n', 5),
      ]),
    ).toEqual(['Hofer', 'Spar']);
  });
});
