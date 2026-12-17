import { describe, expect, it } from 'vitest';
import { getOptionLabel, getOptionValue } from './options';

describe('getOptionLabel', () => {
  it.each([
    ['the given key', { name: 'Apple', label: 'Other' }, 'name', 'Apple'],
    ['label', { label: 'Apple', id: 1 }, undefined, 'Apple'],
    ['id before key and value', { value: 'a', key: 'b', id: 1 }, undefined, 1],
    ['key before value', { value: 'a', key: 'b' }, undefined, 'b'],
    ['value', { value: 'a' }, 'missing', 'a'],
    ['a falsy label', { label: 0, id: 5 }, 'label', 0],
  ])('uses %s', (_, option, key, expected) => {
    expect(getOptionLabel(option, key)).toBe(expected);
  });

  it.each([null, undefined, 'raw', 3, {}, { other: 1 }])('returns the fallback for %j', option => {
    expect(getOptionLabel(option, 'name', 'fallback')).toBe('fallback');
  });
});

describe('getOptionValue', () => {
  it('uses the given key', () => {
    expect(getOptionValue({ code: 'nl', id: 1 }, 'code')).toBe('nl');
  });

  it('falls back to id, key and value', () => {
    expect(getOptionValue({ value: 'a', key: 'b', id: 1 })).toBe(1);
    expect(getOptionValue({ value: 'a', key: 'b' })).toBe('b');
    expect(getOptionValue({ value: 'a' })).toBe('a');
  });

  it('does not use the label as a value', () => {
    expect(getOptionValue({ label: 'Apple' })).toBeUndefined();
  });

  it.each([0, false, '', null, 2, '2'])('preserves the value %j and its type', value => {
    expect(getOptionValue({ value }, 'value', 'fallback')).toBe(value);
  });

  it('returns the fallback for values that are not objects', () => {
    expect(getOptionValue('999', 'value', '999')).toBe('999');
    expect(getOptionValue(null, 'value', null)).toBeNull();
  });
});
