import { CalendarDate, resetLocalTimeZone, setLocalTimeZone } from '@internationalized/date';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  calendarDateToFormValue,
  datesToFormValue,
  formValueToCalendarDate,
  formValueToDates,
  formValueToRange,
  rangeToFormValue,
} from './formDates';

const day = new CalendarDate(2026, 3, 15);

describe.each(['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati'])('in %s', timeZone => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetLocalTimeZone();
  });

  it.each([
    ['its own output', () => calendarDateToFormValue(day)],
    ['an ISO timestamp at midnight UTC', () => '2026-03-15T00:00:00.000000Z'],
    ['a date without a time', () => '2026-03-15'],
    ['local midnight', () => new Date(2026, 2, 15)],
  ])('reads %s as the same day', (_, value) => {
    vi.stubEnv('TZ', timeZone);
    // The library caches the time zone
    setLocalTimeZone(timeZone);
    expect(formValueToCalendarDate(value())?.toString()).toBe('2026-03-15');
  });
});

describe('date form values', () => {
  it.each([undefined, null, '', 'nonsense', 0, false, {}])('has no day for %s', value => {
    expect(formValueToCalendarDate(value)).toBeUndefined();
  });

  it('converts multiple days in both directions', () => {
    const value = datesToFormValue([day, day.add({ days: 1 })]);
    expect(value).toEqual([new Date('2026-03-15T00:00:00Z'), new Date('2026-03-16T00:00:00Z')]);
    expect(formValueToDates(value, true)?.toString()).toBe('2026-03-15,2026-03-16');
  });

  it('wraps a single value for a multiple field', () => {
    expect(formValueToDates('2026-03-15', true)).toEqual([day]);
    expect(formValueToDates(undefined, true)).toEqual([]);
  });

  it('reads the ends of a range from dates and from strings', () => {
    expect(formValueToRange({ start: '2026-03-15', end: new Date('2026-03-20T00:00:00Z') })).toEqual({
      start: day,
      end: day.set({ day: 20 }),
    });
  });

  it('keeps a range with only a start', () => {
    expect(rangeToFormValue({ start: day, end: undefined })).toEqual({
      start: new Date('2026-03-15T00:00:00Z'),
      end: undefined,
    });
  });

  it.each([undefined, null, {}, { start: null, end: null }, 'text'])('has no range for %s', value => {
    expect(formValueToRange(value)).toBeUndefined();
  });

  it('has no value for an empty range', () => {
    expect(rangeToFormValue({ start: undefined, end: undefined })).toBeUndefined();
  });
});
