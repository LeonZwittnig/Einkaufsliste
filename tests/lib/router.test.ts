import { describe, expect, it } from 'vitest';
import { parseRoute } from '../../src/router';

describe('parseRoute', () => {
  it('home', () => {
    expect(parseRoute('')).toEqual({ name: 'home' });
    expect(parseRoute('#/')).toEqual({ name: 'home' });
  });
  it('list', () => {
    expect(parseRoute('#/liste/abc')).toEqual({ name: 'list', id: 'abc' });
  });
  it('join', () => {
    expect(parseRoute('#/beitreten/L1/code_-x')).toEqual({ name: 'join', listId: 'L1', code: 'code_-x' });
  });
  it('unknown or malformed goes home', () => {
    expect(parseRoute('#/foo')).toEqual({ name: 'home' });
    expect(parseRoute('#/liste')).toEqual({ name: 'home' });
    expect(parseRoute('#/beitreten/a')).toEqual({ name: 'home' });
    expect(parseRoute('#/liste/a/b')).toEqual({ name: 'home' });
  });
});
