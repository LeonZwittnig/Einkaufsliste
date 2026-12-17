import { describe, expect, it } from 'vitest';
import { clampSwipe, formatItemLine, swipeShouldDelete } from '../../src/lib/itemline';

describe('formatItemLine', () => {
  it('joins all parts', () => {
    expect(formatItemLine({ store: 'Hofer', quantity: '2 Stk', product: 'Avocado', price: '1,49 €' })).toBe(
      'Hofer · 2 Stk · Avocado · 1,49 €',
    );
  });
  it('omits empty parts', () => {
    expect(formatItemLine({ product: 'Milch' })).toBe('Milch');
    expect(formatItemLine({ store: 'Spar', quantity: ' ', product: 'Schinken', price: '' })).toBe('Spar · Schinken');
  });
});

describe('swipe', () => {
  it('deletes from 40 % to the left', () => {
    expect(swipeShouldDelete(-160, 400)).toBe(true);
    expect(swipeShouldDelete(-159, 400)).toBe(false);
    expect(swipeShouldDelete(200, 400)).toBe(false);
    expect(swipeShouldDelete(-10, 0)).toBe(false);
  });
  it('clamps', () => {
    expect(clampSwipe(30, 400)).toBe(0);
    expect(clampSwipe(-500, 400)).toBe(-400);
    expect(clampSwipe(-50, 400)).toBe(-50);
  });
});
