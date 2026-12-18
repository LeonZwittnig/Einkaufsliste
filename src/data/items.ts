import {
  collection,
  deleteField,
  doc,
  FieldPath,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  waitForPendingWrites,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import { productKey } from '../lib/products';
import type { Item } from '../lib/types';
import { toItem } from './convert';

/** Firestore erlaubt 500 Schreibvorgänge pro Batch. */
const BATCH_LIMIT = 450;

const itemsCol = (listId: string) => collection(db, 'lists', listId, 'items');
const itemRef = (listId: string, id: string) => doc(db, 'lists', listId, 'items', id);

type NewItem = Omit<Item, 'id' | 'createdAt' | 'checked' | 'starred' | 'checkedAt'>;
const OPTIONAL_TEXT = ['store', 'quantity', 'price', 'note'] as const;

function trimmedOrUndefined(v: string | undefined): string | undefined {
  const t = v?.trim();
  return t ? t : undefined;
}

function checkedFields(checked: boolean) {
  return { checked, checkedAt: checked ? serverTimestamp() : deleteField() };
}

export function subscribeItems(listId: string, cb: (items: Item[]) => void): Unsubscribe {
  let unsub: Unsubscribe = () => undefined;
  let cancelled = false;
  const attach = (retry: boolean) => {
    unsub = onSnapshot(
      itemsCol(listId),
      (snap) => cb(snap.docs.map(toItem)),
      (err) => {
        // Liste lokal eben angelegt, Server kennt sie noch nicht: abwarten und einmal neu abonnieren.
        if (retry && (err as { code?: string }).code === 'permission-denied') {
          waitForPendingWrites(db)
            .catch(() => undefined)
            .then(() => {
              if (!cancelled) attach(false);
            });
          return;
        }
        console.warn('subscribeItems', err);
        cb([]);
      },
    );
  };
  attach(true);
  return () => {
    cancelled = true;
    unsub();
  };
}

export async function addItem(listId: string, uid: string, data: NewItem): Promise<void> {
  const name = data.product.trim();
  if (!name) throw new Error('Produkt fehlt');
  const ref = doc(itemsCol(listId));
  const payload: Record<string, unknown> = {
    product: name,
    checked: false,
    starred: false,
    createdAt: serverTimestamp(),
    createdBy: uid,
  };
  for (const k of OPTIONAL_TEXT) {
    const v = trimmedOrUndefined(data[k]);
    if (v !== undefined) payload[k] = v;
  }
  if (data.validFrom && data.validTo) {
    payload.validFrom = data.validFrom;
    payload.validTo = data.validTo;
  }
  const batch = writeBatch(db);
  batch.set(ref, payload);
  const key = productKey(name);
  batch.update(
    doc(db, 'lists', listId),
    new FieldPath('products', key, 'name'),
    name,
    new FieldPath('products', key, 'count'),
    increment(1),
  );
  await batch.commit();
}

export async function updateItem(listId: string, id: string, patch: Partial<Item>): Promise<void> {
  const out: Record<string, unknown> = {};
  if (patch.product !== undefined) out.product = patch.product.trim();
  for (const k of OPTIONAL_TEXT) {
    if (k in patch) out[k] = trimmedOrUndefined(patch[k]) ?? deleteField();
  }
  if ('validFrom' in patch || 'validTo' in patch) {
    if (patch.validFrom && patch.validTo) {
      out.validFrom = patch.validFrom;
      out.validTo = patch.validTo;
    } else {
      out.validFrom = deleteField();
      out.validTo = deleteField();
    }
  }
  if (patch.starred !== undefined) out.starred = patch.starred;
  if (patch.checked !== undefined) Object.assign(out, checkedFields(patch.checked));
  if (Object.keys(out).length === 0) return;
  const batch = writeBatch(db);
  batch.update(itemRef(listId, id), out);
  await batch.commit();
}

export async function setChecked(listId: string, id: string, checked: boolean): Promise<void> {
  const batch = writeBatch(db);
  batch.update(itemRef(listId, id), checkedFields(checked));
  await batch.commit();
}

export async function setStarred(listId: string, id: string, starred: boolean): Promise<void> {
  const batch = writeBatch(db);
  batch.update(itemRef(listId, id), { starred });
  await batch.commit();
}

/** Löscht den Eintrag und gibt ihn für „Rückgängig“ zurück. */
export async function deleteItem(listId: string, item: Item): Promise<Item> {
  const batch = writeBatch(db);
  batch.delete(itemRef(listId, item.id));
  await batch.commit();
  return item;
}

/** Stellt einen gelöschten Eintrag mit gleicher ID und Originalzeit wieder her (Zähler bleibt unverändert). */
export async function restoreItem(listId: string, item: Item): Promise<void> {
  const payload: Record<string, unknown> = {
    product: item.product,
    checked: item.checked,
    starred: item.starred,
    createdAt: new Date(item.createdAt),
  };
  for (const k of OPTIONAL_TEXT) if (item[k]) payload[k] = item[k];
  if (item.validFrom && item.validTo) {
    payload.validFrom = item.validFrom;
    payload.validTo = item.validTo;
  }
  if (item.checkedAt !== undefined) payload.checkedAt = new Date(item.checkedAt);
  const batch = writeBatch(db);
  batch.set(itemRef(listId, item.id), payload);
  await batch.commit();
}

export async function clearChecked(listId: string): Promise<void> {
  const snap = await getDocs(query(itemsCol(listId), where('checked', '==', true)));
  if (snap.empty) return;
  for (let i = 0; i < snap.docs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + BATCH_LIMIT).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}
