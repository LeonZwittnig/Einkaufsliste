import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it, expect } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  arrayRemove,
  arrayUnion,
  deleteDoc,
  doc,
  collection,
  collectionGroup,
  query,
  where,
  FieldPath,
  getDocs,
  type Firestore,
  getDoc,
  increment,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { joinListWith } from '../../src/data/join';

let env: RulesTestEnvironment;

const listData = {
  name: 'Wocheneinkauf',
  emoji: '🛒',
  color: '#2563eb',
  ownerId: 'alice',
  memberIds: ['alice', 'bob'],
  inviteCode: 'CODE1234567890123456AB',
  stores: ['Billa'],
  products: {},
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-einkaufsliste',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'lists/l1'), listData);
    await setDoc(doc(ctx.firestore(), 'lists/l1/items/i1'), { product: 'Milch', checked: false });
  });
});

const fs = (uid: string) => db(uid) as unknown as Firestore;
const db = (uid: string) => env.authenticatedContext(uid).firestore();

describe('Firestore-Regeln', () => {
  it('Mitglied liest und schreibt Liste und Einträge', async () => {
    const d = db('bob');
    await assertSucceeds(getDoc(doc(d, 'lists/l1')));
    await assertSucceeds(updateDoc(doc(d, 'lists/l1'), { name: 'Neu', stores: ['Spar'] }));
    await assertSucceeds(getDoc(doc(d, 'lists/l1/items/i1')));
    await assertSucceeds(setDoc(doc(d, 'lists/l1/items/i2'), { product: 'Brot' }));
    await assertSucceeds(updateDoc(doc(d, 'lists/l1/items/i2'), { checked: true }));
    await assertSucceeds(deleteDoc(doc(d, 'lists/l1/items/i2')));
  });

  it('Fremder kann Liste und Einträge weder lesen noch schreiben', async () => {
    const d = db('eve');
    await assertFails(getDoc(doc(d, 'lists/l1')));
    await assertFails(updateDoc(doc(d, 'lists/l1'), { name: 'X' }));
    await assertFails(getDoc(doc(d, 'lists/l1/items/i1')));
    await assertFails(setDoc(doc(d, 'lists/l1/items/i9'), { product: 'X' }));
    await assertFails(deleteDoc(doc(d, 'lists/l1/items/i1')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'lists/l1')));
  });

  const CODE = listData.inviteCode;
  const join = (uid: string, code: string | null, extra: Record<string, unknown> = {}, member = uid) => {
    const args: unknown[] = ['memberIds', arrayUnion(member)];
    if (code !== null) args.push(new FieldPath('joinCodes', uid), code);
    for (const [k, v] of Object.entries(extra)) args.push(k, v);
    const [f, v, ...rest] = args;
    return updateDoc(doc(db(uid), 'lists/l1'), f as string, v, ...rest);
  };

  it('Fremder tritt mit richtigem Code bei', async () => {
    await assertSucceeds(join('eve', CODE));
    await assertSucceeds(getDoc(doc(db('eve'), 'lists/l1')));
  });

  it('Fremder mit falschem oder fehlendem Code scheitert', async () => {
    await assertFails(join('eve', 'falsch'));
    await assertFails(join('eve', null));
  });

  it('Fremder kann beim Beitritt keine fremde uid hinzufügen und kein anderes Feld ändern', async () => {
    await assertFails(join('eve', CODE, {}, 'mallory'));
    await assertFails(updateDoc(doc(db('eve'), 'lists/l1'), 'memberIds', arrayUnion('eve', 'mallory'), new FieldPath('joinCodes', 'eve'), CODE));
    await assertFails(join('eve', CODE, { name: 'Hack' }));
    await assertFails(join('eve', CODE, { ownerId: 'eve' }));
    await assertFails(updateDoc(doc(db('eve'), 'lists/l1'), 'memberIds', ['eve'], new FieldPath('joinCodes', 'eve'), CODE));
  });

  it('Nach einem Beitritt kommt niemand ohne Code hinein (Regression)', async () => {
    await assertSucceeds(join('bob2', CODE));
    await assertFails(join('eve', null));
  });

  it('Beitritt mit joinCodes-Eintrag für eine fremde uid scheitert', async () => {
    await assertSucceeds(join('bob2', CODE));
    await assertFails(
      updateDoc(doc(db('eve'), 'lists/l1'), 'memberIds', arrayUnion('eve'), new FieldPath('joinCodes', 'bob2'), CODE),
    );
    await assertFails(
      updateDoc(doc(db('eve'), 'lists/l1'), 'memberIds', arrayUnion('eve'), new FieldPath('joinCodes', 'eve'), CODE, new FieldPath('joinCodes', 'zed'), CODE),
    );
  });

  it('Nach renewInvite scheitert Beitritt mit altem Code, trotz altem joinCodes-Eintrag', async () => {
    await assertSucceeds(join('bob2', CODE));
    await assertSucceeds(updateDoc(doc(db('alice'), 'lists/l1'), { inviteCode: 'NEUERCODE' }));
    await assertFails(join('eve', CODE));
    await assertSucceeds(join('eve', 'NEUERCODE'));
  });

  it('joinList: Ersteller öffnet eigenen Link ohne Fehler', async () => {
    await expect(joinListWith(fs('alice'), 'l1', 'alice', CODE)).resolves.toBeUndefined();
  });

  it('joinList: Mitglied von vor renewInvite ohne Fehler', async () => {
    await assertSucceeds(join('bob2', CODE));
    await assertSucceeds(updateDoc(doc(db('alice'), 'lists/l1'), { inviteCode: 'NEUERCODE' }));
    await expect(joinListWith(fs('bob2'), 'l1', 'bob2', CODE)).resolves.toBeUndefined();
  });

  it('joinList: Fremder tritt mit Code bei, mit falschem Code nicht', async () => {
    await expect(joinListWith(fs('eve'), 'l1', 'eve', 'falsch')).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(joinListWith(fs('eve'), 'l1', 'eve', CODE)).resolves.toBeUndefined();
    await assertSucceeds(getDoc(doc(db('eve'), 'lists/l1')));
  });

  it('Mitglied kann joinCodes nicht ändern', async () => {
    await assertFails(updateDoc(doc(db('bob'), 'lists/l1'), new FieldPath('joinCodes', 'eve'), CODE));
    await assertFails(updateDoc(doc(db('alice'), 'lists/l1'), new FieldPath('joinCodes', 'eve'), CODE));
  });

  it('Mitglied kann Liste nicht löschen, ownerId und inviteCode nicht ändern', async () => {
    const d = db('bob');
    await assertFails(deleteDoc(doc(d, 'lists/l1')));
    await assertFails(updateDoc(doc(d, 'lists/l1'), { ownerId: 'bob' }));
    await assertFails(updateDoc(doc(d, 'lists/l1'), { inviteCode: 'NEU' }));
    await assertFails(updateDoc(doc(d, 'lists/l1'), { memberIds: arrayUnion('eve') }));
    await assertFails(updateDoc(doc(d, 'lists/l1'), { memberIds: arrayRemove('alice') }));
  });

  it('Ersteller löscht Liste und erneuert inviteCode', async () => {
    const d = db('alice');
    await assertSucceeds(updateDoc(doc(d, 'lists/l1'), { inviteCode: 'NEUERCODE' }));
    await assertSucceeds(deleteDoc(doc(d, 'lists/l1')));
  });

  it('Ersteller löscht Liste samt Einträgen in einem Batch', async () => {
    const d = db('alice');
    const batch = writeBatch(d);
    batch.delete(doc(d, 'lists/l1/items/i1'));
    batch.delete(doc(d, 'lists/l1'));
    await assertSucceeds(batch.commit());
  });

  it('Mitglied entfernt nur sich selbst aus memberIds', async () => {
    const d = db('bob');
    await assertSucceeds(updateDoc(doc(d, 'lists/l1'), { memberIds: arrayRemove('bob') }));
  });

  it('Ersteller kann nicht per Verlassen aussteigen', async () => {
    await assertFails(updateDoc(doc(db('alice'), 'lists/l1'), { memberIds: arrayRemove('alice') }));
  });

  it('Produktzähler: zwei Mitglieder erhöhen "1.5 l milch" per increment → count == 2', async () => {
    const key = '1.5 l milch';
    for (const uid of ['alice', 'bob']) {
      await assertSucceeds(
        updateDoc(
          doc(db(uid), 'lists/l1'),
          new FieldPath('products', key, 'name'),
          '1.5 l Milch',
          new FieldPath('products', key, 'count'),
          increment(1),
        ),
      );
    }
    const snap = await assertSucceeds(getDoc(doc(db('alice'), 'lists/l1')));
    const products = snap.data()!.products;
    expect(products[key].count).toBe(2);
    expect(products['1']).toBeUndefined();
  });

  it('Liste anlegen nur mit ownerId == auth.uid und memberIds == [auth.uid]', async () => {
    const d = db('carol');
    const base = { ...listData };
    await assertSucceeds(setDoc(doc(d, 'lists/n1'), { ...base, ownerId: 'carol', memberIds: ['carol'] }));
    await assertFails(setDoc(doc(d, 'lists/n2'), { ...base, ownerId: 'alice', memberIds: ['carol'] }));
    await assertFails(setDoc(doc(d, 'lists/n3'), { ...base, ownerId: 'carol', memberIds: ['carol', 'alice'] }));
    await assertFails(setDoc(doc(d, 'lists/n4'), { ...base, ownerId: 'carol', memberIds: ['alice'] }));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'lists/n5'), base));
  });
  it('Nicht existierende Liste ist lesbar, ihre (verwaisten) Einträge und Fremdes nicht', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'lists/gone/items/o1'), { product: 'Waise', checked: false });
    });
    const d = db('carol');
    await assertSucceeds(getDoc(doc(d, 'lists/gibtesnicht')));
    await assertFails(getDoc(doc(d, 'lists/l1')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'lists/gibtesnicht')));
    // Verwaiste Einträge einer nicht mehr existierenden Liste
    await assertFails(getDoc(doc(d, 'lists/gone/items/o1')));
    await assertFails(getDocs(collection(d, 'lists/gone/items')));
    await assertFails(getDocs(collection(d, 'lists/l1/items')));
  });

  it('Auflisten und Abfragen fremder Listen sind verboten', async () => {
    const d = db('carol');
    await assertFails(getDocs(collection(d, 'lists')));
    await assertFails(getDocs(query(collection(d, 'lists'), where('ownerId', '==', 'alice'))));
    await assertFails(getDocs(query(collection(d, 'lists'), where('memberIds', 'array-contains', 'alice'))));
    await assertFails(getDocs(collectionGroup(d, 'items')));
  });
});
