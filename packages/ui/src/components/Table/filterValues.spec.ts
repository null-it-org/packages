import { CalendarDate } from '@internationalized/date';
import { describe, expect, it } from 'vitest';
import { describeFilter, filterToParameter, parameterToFilter } from './filterValues';
import type { DataTableFilter } from './types';

const options = [
  { value: 1, label: 'One' },
  { value: 2, label: 'Two' },
];
const select: DataTableFilter = { type: 'select', options };
const multiple: DataTableFilter = { type: 'select', options, multiple: true };
const range = { start: new CalendarDate(2026, 3, 1), end: new CalendarDate(2026, 3, 9) };

describe('filterToParameter', () => {
  it.each([
    ['', { type: 'search' }, undefined],
    ['   ', { type: 'search' }, undefined],
    ['foo, bar', { type: 'search' }, 'foo, bar'],
    [{ label: 'No', value: false }, { type: 'boolean' }, 'false'],
    [new CalendarDate(2026, 3, 1), { type: 'date' }, '2026-03-01'],
    [range, { type: 'daterange' }, '2026-03-01,2026-03-09'],
    [{ start: new CalendarDate(2026, 3, 1) }, { type: 'daterange' }, undefined],
    [options[1], select, '2'],
    [2, select, '2'],
    [options, multiple, '1,2'],
    [[], multiple, undefined],
    [{ id: 7, name: 'Remote' }, { type: 'remoteselect', url: '/x' }, '7'],
    [null, select, undefined],
  ] as [unknown, DataTableFilter, string | undefined][])('%j (%j) becomes %s', (value, filter, expected) => {
    expect(filterToParameter(value, filter)).toBe(expected);
  });
});

describe('parameterToFilter', () => {
  it('does not split a search term on commas', () => {
    expect(parameterToFilter('foo,bar', { type: 'search' })).toBe('foo,bar');
  });

  it('parses booleans with their labels', () => {
    expect(parameterToFilter('false', { type: 'boolean', falseLabel: 'Nope' })).toEqual({
      label: 'Nope',
      value: false,
    });
    expect(parameterToFilter('banana', { type: 'boolean' })).toBeUndefined();
  });

  it('parses dates as calendar days', () => {
    expect(parameterToFilter('2026-03-01', { type: 'date' })).toEqual(new CalendarDate(2026, 3, 1));
    expect(parameterToFilter('2026-03-01,2026-03-09', { type: 'daterange' })).toEqual(range);
  });

  it('drops invalid dates', () => {
    expect(parameterToFilter('nonsense', { type: 'date' })).toBeUndefined();
    expect(parameterToFilter('2026-03-01', { type: 'daterange' })).toBeUndefined();
  });

  it('resolves select values to their option, also when the values are numbers', () => {
    expect(parameterToFilter('2', select)).toBe(options[1]);
    expect(parameterToFilter('1,2', multiple)).toEqual(options);
    expect(parameterToFilter('9', select)).toBe('9');
  });

  it('keeps a single selected value of a multiple select in an array', () => {
    expect(parameterToFilter('1', multiple)).toEqual([options[0]]);
  });
});

describe('describeFilter', () => {
  it('uses the labels of options', () => {
    expect(describeFilter(options, multiple)).toBe('One, Two');
    expect(describeFilter({ label: 'Yes', value: true }, { type: 'boolean' })).toBe('Yes');
  });

  it('shows both days of a range', () => {
    expect(describeFilter(range, { type: 'daterange' })).toBe('2026-03-01 - 2026-03-09');
  });
});
