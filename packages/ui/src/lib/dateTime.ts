import {
  CalendarDate,
  DateFormatter,
  fromDate,
  getLocalTimeZone,
  parseDate,
  toCalendarDate,
  type DateValue,
} from '@internationalized/date';

/**
 * Converts a `Date` or a date string to the calendar day it falls on.
 *
 * A date without a time (`2026-03-15`) is already a calendar day and is read as is. A `Date` or a timestamp is an
 * instant, of which the day depends on the time zone: the local one, unless `timeZone` is given.
 */
export function dateToCalendarDate(
  date: Date | string | undefined | null,
  timeZone: string = getLocalTimeZone(),
): CalendarDate | undefined {
  if (!date) {
    return undefined;
  }

  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    try {
      const parsed = parseDate(date);
      // `parseDate` constrains days that don't exist, like February 31st
      return parsed.toString() === date ? parsed : undefined;
    } catch {
      return undefined;
    }
  }

  const instant = new Date(date);
  if (isNaN(instant.getTime())) {
    return undefined;
  }

  return toCalendarDate(fromDate(instant, timeZone));
}

function formatter(locale: string) {
  // The day is converted to midnight UTC and formatted in UTC, so the time zone of the user can't shift it
  return new DateFormatter(locale, { dateStyle: 'long', timeZone: 'UTC' });
}

/** Formats the calendar day of the value, like `March 15, 2026` */
export function formatDate(date: DateValue, locale = 'en-US'): string {
  return formatter(locale).format(toCalendarDate(date).toDate('UTC'));
}

/** Formats the calendar days of a range, like `March 15 – 20, 2026` */
export function formatDateRange(start: DateValue, end: DateValue, locale = 'en-US'): string {
  return formatter(locale).formatRange(toCalendarDate(start).toDate('UTC'), toCalendarDate(end).toDate('UTC'));
}
