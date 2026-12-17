import { describe, expect, it } from 'vitest';
import { getPath, setPath } from './formPath';

describe('getPath', () => {
  const data = { name: 'a', user: { address: { city: 'Utrecht' } }, items: [{ qty: 0 }], empty: null };

  it.each([
    ['name', 'a'],
    ['user.address.city', 'Utrecht'],
    ['items.0.qty', 0],
    ['empty', null],
    ['empty.deeper', undefined],
    ['missing.deeper', undefined],
    ['toString', undefined],
  ])('reads %s', (path, expected) => {
    expect(getPath(data, path)).toBe(expected);
  });
});

describe('setPath', () => {
  it.each([0, false, '', null, undefined])('writes %s', value => {
    const data = { a: { b: 'before' } };
    setPath(data, 'a.b', value);
    expect(data.a.b).toBe(value);
  });

  it('creates missing objects and arrays', () => {
    const data = {};
    setPath(data, 'items.0.name', 'first');
    expect(data).toEqual({ items: [{ name: 'first' }] });
  });

  it('replaces null along the way', () => {
    const data = { user: null };
    setPath(data, 'user.name', 'Jane');
    expect(data).toEqual({ user: { name: 'Jane' } });
  });

  it.each(['__proto__.polluted', 'a.constructor.b', 'prototype'])('refuses %s', path => {
    expect(() => setPath({}, path, true)).toThrow();
  });
});
