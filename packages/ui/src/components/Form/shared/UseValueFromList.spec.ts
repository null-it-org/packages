import { describe, expect, it } from 'vitest';
import { nextTick, ref, shallowRef } from 'vue';
import { resolveValueFromList, useValueFromList } from './UseValueFromList';

const one = { label: 'One', value: 1 };
const two = { label: 'Two', value: 2 };
const zero = { label: 'Zero', value: 0 };
const options = [zero, one, two];

describe('resolveValueFromList', () => {
  it.each([
    ['a raw value', 2, two],
    ['a falsy raw value', 0, zero],
    ['a partial option', { value: 1 }, one],
    ['a complete option', one, one],
    ['a value of another type', '2', '2'],
    ['a value that is not in the list', 999, 999],
    ['null', null, null],
    ['undefined', undefined, undefined],
  ])('resolves %s', (_, value, expected) => {
    expect(resolveValueFromList(value, options, 'value')).toBe(expected);
  });

  it('resolves the entries of an array', () => {
    expect(resolveValueFromList([999, 2, one], options, 'value')).toEqual([999, two, one]);
  });

  it('returns the same array when nothing changed', () => {
    const value = [one, 999];
    expect(resolveValueFromList(value, options, 'value')).toBe(value);
  });

  it('matches on a custom key', () => {
    const user = { uuid: 'a', name: 'Ann' };
    expect(resolveValueFromList('a', [user], 'uuid')).toBe(user);
  });
});

describe('useValueFromList', () => {
  it('resolves immediately', () => {
    const value = shallowRef<unknown>(2);
    useValueFromList(
      value,
      () => options,
      () => 'value',
    );
    expect(value.value).toBe(two);
  });

  it('resolves once the options arrive', async () => {
    const value = shallowRef<unknown>(2);
    const list = shallowRef<unknown[]>([]);
    useValueFromList(
      value,
      () => list.value,
      () => 'value',
    );
    expect(value.value).toBe(2);

    list.value = options;
    await nextTick();
    expect(value.value).toBe(two);
  });

  it('does not restore a cleared value when the options change', async () => {
    const value = ref<unknown>(2);
    const list = shallowRef<unknown[]>(options);
    useValueFromList(
      value,
      () => list.value,
      () => 'value',
    );

    value.value = null;
    list.value = [...options];
    await nextTick();
    expect(value.value).toBeNull();
  });
});
