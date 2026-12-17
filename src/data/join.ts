import { arrayUnion, doc, FieldPath, getDoc, updateDoc, type Firestore } from 'firebase/firestore';

/**
 * Beitritt: Zuerst lesen. Mitglieder (auch der Ersteller) lesen erfolgreich und
 * brauchen keinen Schreibvorgang. Nicht-Mitglieder bekommen permission-denied
 * und treten per blindem Schreiben mit Code bei.
 */
export async function joinListWith(db: Firestore, id: string, uid: string, code: string): Promise<void> {
  const ref = doc(db, 'lists', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists() && (snap.data().memberIds as string[] | undefined)?.includes(uid)) return;
  } catch (e) {
    if ((e as { code?: string }).code !== 'permission-denied') throw e;
  }
  await updateDoc(ref, 'memberIds', arrayUnion(uid), new FieldPath('joinCodes', uid), code);
  await getDoc(ref);
}
