export const MSG_OFFLINE = 'Keine Verbindung. Bitte versuche es noch einmal.';
export const MSG_INVALID = 'Der Link ist ungültig oder abgelaufen.';

/** Beitrittsfehler -> deutsche Meldung. Nur `unavailable` ist wiederholbar, alles andere heißt: Link ungültig. */
export function joinErrorMessage(e: unknown): { message: string; retry: boolean } {
  const code = (e as { code?: unknown } | null)?.code;
  if (code === 'unavailable' || code === 'firestore/unavailable') return { message: MSG_OFFLINE, retry: true };
  return { message: MSG_INVALID, retry: false };
}
