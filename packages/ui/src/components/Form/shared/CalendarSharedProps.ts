import type { DateValue } from '@internationalized/date';

/** Props shared by the inputs that show a calendar. */
export type CalendarSharedProps = {
  /** The first day that can be selected */
  minValue?: DateValue;
  /** The last day that can be selected */
  maxValue?: DateValue;
  /** Return `true` for days that are shown, but can't be selected */
  isDateUnavailable?: (date: DateValue) => boolean;
  /** The month that is shown while there is no value. Defaults to the current month. */
  defaultMonth?: DateValue;
  /** Locale of the month names, weekdays and formatted dates */
  locale?: string;
  numberOfMonths?: number;
  /** First day of the week, where 0 is Sunday. Defaults to that of the locale. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
};

/** Spread into `withDefaults`. */
export const CalendarSharedDefaults = {
  minValue: undefined,
  maxValue: undefined,
  isDateUnavailable: undefined,
  defaultMonth: undefined,
  locale: 'en-US',
  numberOfMonths: 1,
  weekStartsOn: undefined,
};

/** A range of dates. `end` is missing while the user has only picked the first day. */
export type DateRangeValue = {
  start: DateValue | undefined;
  end: DateValue | undefined;
};
