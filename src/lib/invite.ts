const CODE_LENGTH = 22;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

/** 22 zufällige Base64url-Zeichen (132 Bit). */
export function newInviteCode(): string {
  // 256 % 64 === 0 -> kein Modulo-Bias
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % 64];
  return out;
}

export function buildJoinUrl(base: string, listId: string, code: string): string {
  return `${base}#/beitreten/${listId}/${code}`;
}

export function parseJoinHash(hash: string): { listId: string; code: string } | null {
  const m = /^#\/beitreten\/([^/?#]+)\/([^/?#]+)$/.exec(hash);
  return m ? { listId: m[1], code: m[2] } : null;
}
