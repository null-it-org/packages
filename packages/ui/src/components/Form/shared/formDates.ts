import { toCalendarDate, type DateValue } from '@internationalized/date';
import { dateToCalendarDate } from '../../../lib/dateTime';
import type { DateRangeValue } from './CalendarSharedProps';
import type { FormValue } from './FormContext';

/** A selected day is kept in the form as midnight UTC */
export function calendarDateToFormValue(date: DateValue | null | undefined): Date | undefined {
  return date ? toCalendarDate(date).toDate('UTC') : undefined;
}

/**
 * Reads a day from the form. Midnight UTC is what the fields write (and what Laravel serialises a date cast to), so it
 * is read in UTC: in the local time zone it would be the previous day west of UTC.
 */
export function formValueToCalendarDate(value: unknown) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return dateToCalendarDate(value);
  }

  if (!(value instanceof Date) && typeof value !== 'string') {
    return undefined;
  }

  const instant = new Date(value);
  const isUtcMidnight = instant.getTime() % 86_400_000 === 0;
  return dateToCalendarDate(instant, isUtcMidnight ? 'UTC' : undefined);
}

export function datesToFormValue(value: DateValue | DateValue[] | null | undefined): FormValue {
  return Array.isArray(value) ? value.map(calendarDateToFormValue) : calendarDateToFormValue(value);
}

export function formValueToDates(value: unknown, multiple = false) {
  if (!multiple && !Array.isArray(value)) {
    return formValueToCalendarDate(value);
  }

  const values: unknown[] = Array.isArray(value) ? value : [value];
  return values.map(formValueToCalendarDate).filter(date => date !== undefined);
}

export function rangeToFormValue(value: DateRangeValue | null | undefined): FormValue {
  if (!value?.start && !value?.end) {
    return undefined;
  }

  return { start: calendarDateToFormValue(value.start), end: calendarDateToFormValue(value.end) };
}

export function formValueToRange(value: unknown): DateRangeValue | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }

  const { start, end } = value as { start?: unknown; end?: unknown };
  const range = { start: formValueToCalendarDate(start), end: formValueToCalendarDate(end) };
  return range.start || range.end ? range : undefined;
}
