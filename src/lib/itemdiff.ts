import type { Item } from './types';

export interface ItemFields {
  product: string;
  store?: string;
  quantity?: string;
  price?: string;
  note?: string;
  validFrom?: string;
  validTo?: string;
}

const TEXT = ['product', 'store', 'quantity', 'price', 'note'] as const;

/**
 * Nur die geänderten Felder. Ein gelöschtes Feld steht als `undefined` im Ergebnis
 * (Schlüssel vorhanden). Von/Bis zählen als eine Einheit: ändert sich eines, kommen beide.
 */
export function diffItemPatch(original: ItemFields | Item, edited: ItemFields): Partial<ItemFields> {
  const patch: Partial<ItemFields> = {};
  for (const k of TEXT) {
    if (original[k] !== edited[k]) patch[k] = edited[k];
  }
  if (original.validFrom !== edited.validFrom || original.validTo !== edited.validTo) {
    patch.validFrom = edited.validFrom;
    patch.validTo = edited.validTo;
  }
  return patch;
}
