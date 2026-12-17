import type { Item } from './types';

/** Geschäft · Menge · Produkt · Preis – leere Teile entfallen. */
export function formatItemLine(item: Pick<Item, 'store' | 'quantity' | 'product' | 'price'>): string {
  return [item.store, item.quantity, item.product, item.price]
    .map((p) => p?.trim())
    .filter((p): p is string => !!p)
    .join(' · ');
}

export const SWIPE_DELETE_RATIO = 0.4;

/** dx < 0 = nach links. Löschen ab 40 % der Zeilenbreite. */
export function swipeShouldDelete(dx: number, width: number): boolean {
  return width > 0 && -dx >= width * SWIPE_DELETE_RATIO;
}

/** Verschiebung der Zeile: nur nach links, höchstens Zeilenbreite. */
export function clampSwipe(dx: number, width: number): number {
  return Math.max(-width, Math.min(0, dx));
}
