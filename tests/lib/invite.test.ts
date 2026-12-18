import { describe, expect, it } from 'vitest';
import { buildJoinUrl, newInviteCode, parseJoinHash } from '../../src/lib/invite';

describe('invite', () => {
  it('newInviteCode: 22 Zeichen Base64url, jedes Mal anders', () => {
    const a = newInviteCode();
    expect(a).toHaveLength(22);
    expect(a).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(newInviteCode()).not.toBe(a);
  });
  it('buildJoinUrl', () => {
    expect(buildJoinUrl('https://x.web.app/', 'abc', 'XYZ_-1')).toBe('https://x.web.app/#/beitreten/abc/XYZ_-1');
  });
  it('parseJoinHash gültig', () => {
    expect(parseJoinHash('#/beitreten/abc/XYZ_-1')).toEqual({ listId: 'abc', code: 'XYZ_-1' });
  });
  it('parseJoinHash ungültig', () => {
    expect(parseJoinHash('')).toBeNull();
    expect(parseJoinHash('#/liste/abc')).toBeNull();
    expect(parseJoinHash('#/beitreten/abc')).toBeNull();
    expect(parseJoinHash('#/beitreten//x')).toBeNull();
    expect(parseJoinHash('#/beitreten/abc/x/y')).toBeNull();
  });
});
