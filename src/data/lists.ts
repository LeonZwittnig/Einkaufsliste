import {
  arrayRemove,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  waitForPendingWrites,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import { newInviteCode } from '../lib/invite';
import type { ShoppingList } from '../lib/types';
import { toList } from './convert';
import { joinListWith } from './join';

const START_STORES = ['Billa', 'Billa Plus', 'Spar', 'Hofer', 'Lidl', 'Penny', 'Bipa', 'DM'];

const listRef = (id: string) => doc(db, 'lists', id);

export function subscribeMyLists(uid: string, cb: (lists: ShoppingList[]) => void): Unsubscribe {
  const q = query(collection(db, 'lists'), where('memberIds', 'array-contains', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map(toList).sort((a, b) => a.createdAt - b.createdAt)),
    (err) => {
      console.warn('subscribeMyLists', err);
      cb([]);
    },
  );
}

/**
 * Eine eben lokal angelegte Liste kann vom Server zunächst mit permission-denied abgelehnt werden
 * (das Schreiben ist noch nicht angekommen); der Listener ist dann beendet. Deshalb: auf
 * ausstehende Schreibvorgänge warten und einmal neu abonnieren. Nur ein zweites Verweigern oder ein
 * vom Server bestätigtes „existiert nicht“ meldet null (-> Startbildschirm).
 */
export function subscribeList(id: string, cb: (list: ShoppingList | null) => void): Unsubscribe {
  let unsub: Unsubscribe = () => undefined;
  let cancelled = false;
  const attach = (retry: boolean) => {
    unsub = onSnapshot(
      listRef(id),
      (snap) => {
        if (snap.exists()) cb(toList(snap));
        else if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) cb(null);
      },
      (err) => {
        if (retry && (err as { code?: string }).code === 'permission-denied') {
          waitForPendingWrites(db)
            .catch(() => undefined)
            .then(() => {
              if (!cancelled) attach(false);
            });
        } else cb(null);
      },
    );
  };
  attach(true);
  return () => {
    cancelled = true;
    unsub();
  };
}

/**
 * Legt die Liste an. Die ID wird lokal erzeugt; das Schreiben läuft im Hintergrund
 * (offline löst sich das Promise erst bei Verbindung). Fehler meldet `onError`.
 */
export function createList(
  uid: string,
  name: string,
  emoji: string,
  color: string,
  onError: (e: unknown) => void = (e) => console.warn('createList', e),
): string {
  const ref = doc(collection(db, 'lists'));
  setDoc(ref, {
    name: name.trim(),
    emoji,
    color,
    ownerId: uid,
    memberIds: [uid],
    inviteCode: newInviteCode(),
    stores: START_STORES,
    products: {},
    createdAt: serverTimestamp(),
  }).catch(onError);
  return ref.id;
}

export async function updateListMeta(
  id: string,
  patch: Partial<Pick<ShoppingList, 'name' | 'emoji' | 'color'>>,
): Promise<void> {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) clean[k] = k === 'name' ? v.trim() : v;
  }
  if (Object.keys(clean).length === 0) return;
  await updateDoc(listRef(id), clean);
}

/** Löscht alle Einträge und die Liste in einem Batch. */
export async function deleteList(id: string): Promise<void> {
  const items = await getDocs(collection(db, 'lists', id, 'items'));
  const batch = writeBatch(db);
  items.forEach((d) => batch.delete(d.ref));
  batch.delete(listRef(id));
  await batch.commit();
}

export async function leaveList(id: string, uid: string): Promise<void> {
  await updateDoc(listRef(id), { memberIds: arrayRemove(uid) });
}

export const joinList = (id: string, uid: string, code: string): Promise<void> =>
  joinListWith(db, id, uid, code);

export async function renewInvite(id: string): Promise<string> {
  const code = newInviteCode();
  await updateDoc(listRef(id), { inviteCode: code });
  return code;
}

export async function setStores(id: string, stores: string[]): Promise<void> {
  await updateDoc(listRef(id), { stores });
}

/** Benennt ein Geschäft in der Liste und in allen Einträgen um (ein Batch). */
export async function renameStore(id: string, oldName: string, newName: string): Promise<void> {
  const trimmed = newName.trim();
  const snap = await getDoc(listRef(id));
  const stores: string[] = snap.data()?.stores ?? [];
  const next = stores.map((s) => (s === oldName ? trimmed : s));
  const batch = writeBatch(db);
  batch.update(listRef(id), { stores: next });
  const items = await getDocs(query(collection(db, 'lists', id, 'items'), where('store', '==', oldName)));
  items.forEach((d) => batch.update(d.ref, trimmed ? { store: trimmed } : { store: deleteField() }));
  await batch.commit();
}
