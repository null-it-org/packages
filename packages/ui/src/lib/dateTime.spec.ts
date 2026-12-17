import { CalendarDate, CalendarDateTime, parseZonedDateTime } from '@internationalized/date';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dateToCalendarDate, formatDate, formatDateRange } from './dateTime';

describe('dateToCalendarDate', () => {
  it.each([undefined, null, '', 'not a date', '2026-02-31', '2026-13-01', new Date(NaN)])('rejects %s', value => {
    expect(dateToCalendarDate(value)).toBeUndefined();
  });

  it.each(['Pacific/Kiritimati', 'Europe/Amsterdam', 'UTC', 'America/Los_Angeles', 'Pacific/Pago_Pago'])(
    'reads a date without time as is in %s',
    timeZone => {
      expect(dateToCalendarDate('2026-03-15', timeZone)).toEqual(new CalendarDate(2026, 3, 15));
    },
  );

  // Regression: the day used to be read in UTC, which is the previous day for local midnight east of UTC
  it.each([
    ['2026-03-14T23:00:00Z', 'Europe/Amsterdam', 15],
    ['2026-03-14T23:00:00Z', 'UTC', 14],
    ['2026-03-15T00:00:00+14:00', 'Pacific/Kiritimati', 15],
    ['2026-03-15T06:59:00Z', 'America/Los_Angeles', 14],
    ['2026-03-15T07:00:00Z', 'America/Los_Angeles', 15],
  ])('reads %s in %s as day %i', (value, timeZone, day) => {
    expect(dateToCalendarDate(value, timeZone)).toEqual(new CalendarDate(2026, 3, day));
    expect(dateToCalendarDate(new Date(value), timeZone)).toEqual(new CalendarDate(2026, 3, day));
  });

  it('handles year boundaries and leap days', () => {
    expect(dateToCalendarDate('2025-12-31T23:30:00Z', 'Europe/Amsterdam')).toEqual(new CalendarDate(2026, 1, 1));
    expect(dateToCalendarDate('2028-02-29', 'UTC')).toEqual(new CalendarDate(2028, 2, 29));
  });
});

describe('formatting', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // Regression: ranges were converted to midnight UTC but formatted in the local zone, a day early west of UTC
  describe.each(['Pacific/Kiritimati', 'Europe/Amsterdam', 'UTC', 'America/Los_Angeles', 'Pacific/Pago_Pago'])(
    'in %s',
    timeZone => {
      it('formats a date', () => {
        vi.stubEnv('TZ', timeZone);
        expect(formatDate(new CalendarDate(2026, 3, 15))).toBe('March 15, 2026');
        expect(formatDate(new CalendarDate(2026, 1, 1))).toBe('January 1, 2026');
      });

      it('formats a range', () => {
        vi.stubEnv('TZ', timeZone);
        expect(formatDateRange(new CalendarDate(2026, 3, 15), new CalendarDate(2026, 3, 20))).toMatch(
          /^March 15\s*–\s*20, 2026$/,
        );
      });
    },
  );

  it('uses the calendar day of values with a time', () => {
    expect(formatDate(new CalendarDateTime(2026, 3, 15, 23, 59))).toBe('March 15, 2026');
    expect(formatDate(parseZonedDateTime('2026-03-15T00:30[Pacific/Kiritimati]'))).toBe('March 15, 2026');
  });

  it('formats in the given locale', () => {
    expect(formatDate(new CalendarDate(2026, 3, 15), 'nl-NL')).toBe('15 maart 2026');
  });
});
