import { describe, expect, it } from 'vitest';
import { productKey, suggestProducts, topProducts } from '../../src/lib/products';

const stats = {
  milch: { name: 'Milch', count: 9 },
  hafermilch: { name: 'Hafermilch', count: 12 },
  mineralwasser: { name: 'Mineralwasser', count: 3 },
  '1.5 l milch': { name: '1.5 l Milch', count: 1 },
};

describe('products', () => {
  it('productKey normalisiert', () => {
    expect(productKey('  Hafer  Milch ')).toBe('hafer milch');
  });
  it('suggestProducts: Anfang vor Enthält, dann Zähler', () => {
    expect(suggestProducts(stats, 'mi')).toEqual(['Milch', 'Mineralwasser', 'Hafermilch', '1.5 l Milch']);
    expect(suggestProducts(stats, 'MILCH')).toEqual(['Milch', 'Hafermilch', '1.5 l Milch']);
  });
  it('leere Eingabe und Limit', () => {
    expect(suggestProducts(stats, '')).toEqual([]);
    expect(suggestProducts(stats, '   ')).toEqual([]);
    expect(suggestProducts(stats, 'milch', 2)).toHaveLength(2);
  });
  it('Gleichstand alphabetisch', () => {
    const s = { b: { name: 'Brot', count: 2 }, a: { name: 'Apfel', count: 2 } };
    expect(topProducts(s)).toEqual(['Apfel', 'Brot']);
  });
  it('topProducts', () => {
    expect(topProducts(stats)).toEqual(['Hafermilch', 'Milch', 'Mineralwasser', '1.5 l Milch']);
    expect(topProducts(stats, 2)).toEqual(['Hafermilch', 'Milch']);
  });
});
