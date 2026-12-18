import type { DocumentData, DocumentSnapshot, QueryDocumentSnapshot } from 'firebase/firestore';
import type { Item, ShoppingList } from '../lib/types';

type Snap = DocumentSnapshot | QueryDocumentSnapshot;

function millis(v: unknown): number {
  return v && typeof (v as { toMillis?: unknown }).toMillis === 'function'
    ? (v as { toMillis(): number }).toMillis()
    : Date.now();
}

function read(snap: Snap): DocumentData {
  return snap.data({ serverTimestamps: 'estimate' }) ?? {};
}

export function toList(snap: Snap): ShoppingList {
  const d = read(snap);
  return {
    id: snap.id,
    name: d.name ?? '',
    emoji: d.emoji ?? '🛒',
    color: d.color ?? '#2563eb',
    ownerId: d.ownerId,
    memberIds: d.memberIds ?? [],
    inviteCode: d.inviteCode ?? '',
    stores: d.stores ?? [],
    products: d.products ?? {},
    createdAt: millis(d.createdAt),
  };
}

export function toItem(snap: Snap): Item {
  const d = read(snap);
  const item: Item = {
    id: snap.id,
    product: d.product ?? '',
    starred: d.starred === true,
    checked: d.checked === true,
    createdAt: millis(d.createdAt),
  };
  for (const k of ['store', 'quantity', 'price', 'note', 'validFrom', 'validTo'] as const) {
    if (typeof d[k] === 'string' && d[k] !== '') item[k] = d[k];
  }
  if (d.checkedAt != null) item.checkedAt = millis(d.checkedAt);
  return item;
}
