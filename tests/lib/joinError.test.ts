import { describe, expect, it } from 'vitest';
import { joinErrorMessage, MSG_INVALID, MSG_OFFLINE } from '../../src/lib/joinError';

describe('joinErrorMessage', () => {
  it('unavailable -> Verbindung, wiederholbar', () => {
    expect(joinErrorMessage({ code: 'unavailable' })).toEqual({ message: MSG_OFFLINE, retry: true });
    expect(joinErrorMessage({ code: 'firestore/unavailable' }).retry).toBe(true);
  });
  it('permission-denied, not-found und alles andere -> ungültig', () => {
    for (const e of [{ code: 'permission-denied' }, { code: 'not-found' }, new Error('x'), null, undefined, 'boom']) {
      expect(joinErrorMessage(e)).toEqual({ message: MSG_INVALID, retry: false });
    }
  });
});
