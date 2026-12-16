import type { DateValue } from '@internationalized/date';
import { dateToCalendarDate } from '../../lib/dateTime';
import { getOptionLabel, getOptionValue } from '../../lib/options';
import type { DataTableColumn, DataTableFilter } from './types';

export function filterKeyOf(column: DataTableColumn): string {
  return column.filter?.key ?? column.tanstackDefinition.id;
}

export function booleanOptions(filter: { trueLabel?: string; falseLabel?: string }) {
  return [
    { label: filter.trueLabel ?? 'Yes', value: true },
    { label: filter.falseLabel ?? 'No', value: false },
  ];
}

function valueKeyOf(filter: DataTableFilter & { type: 'select' | 'remoteselect' }): string {
  return filter.valueKey ?? (filter.type === 'remoteselect' ? 'id' : 'value');
}

function formatDay(date: DateValue | null | undefined): string | undefined {
  // Only the calendar day, so the time zone of the user can't shift it
  return date ? date.toString().slice(0, 10) : undefined;
}

/** The value of a filter as it is sent to the server and kept in the URL, or `undefined` when the filter is empty */
export function filterToParameter(value: unknown, filter: DataTableFilter): string | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }

  switch (filter.type) {
    case 'search':
      return (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '') || undefined;
    case 'boolean':
      return String(getOptionValue(value, 'value', value));
    case 'date':
      return formatDay(value as DateValue);
    case 'daterange': {
      const { start, end } = value as { start?: DateValue; end?: DateValue };
      return start && end ? `${formatDay(start)},${formatDay(end)}` : undefined;
    }
    case 'select':
    case 'remoteselect': {
      const values = [value].flat().map(entry => String(getOptionValue(entry, valueKeyOf(filter), entry)));
      return values.length ? values.join(',') : undefined;
    }
  }
}

/** Reads a filter from its URL parameter. Returns `undefined` for values that are no valid filter. */
export function parameterToFilter(value: string, filter: DataTableFilter): unknown {
  if (value === '') {
    return undefined;
  }

  switch (filter.type) {
    case 'search':
      return value;
    case 'boolean':
      return booleanOptions(filter).find(option => String(option.value) === value);
    case 'date':
      return dateToCalendarDate(value);
    case 'daterange': {
      const [start, end] = value.split(',').map(day => dateToCalendarDate(day));
      return start && end ? { start, end } : undefined;
    }
    case 'select':
    case 'remoteselect': {
      const options = filter.type === 'select' ? filter.options : [];
      const resolve = (raw: string) =>
        options.find(option => String(getOptionValue(option, valueKeyOf(filter), option)) === raw) ?? raw;
      return filter.multiple ? value.split(',').map(resolve) : resolve(value);
    }
  }
}

/** The text shown for an applied filter */
export function describeFilter(value: unknown, filter: DataTableFilter | undefined): string {
  if (!filter) {
    return String(value);
  }

  switch (filter.type) {
    case 'boolean':
      return String(getOptionLabel(value, 'label', value));
    case 'daterange':
      return filterToParameter(value, filter)?.replace(',', ' - ') ?? '';
    case 'select':
    case 'remoteselect': {
      const labelKey = filter.labelKey ?? (filter.type === 'select' ? 'label' : 'id');
      return [value]
        .flat()
        .map(entry => String(getOptionLabel(entry, labelKey, entry)))
        .join(', ');
    }
    default:
      return filterToParameter(value, filter) ?? '';
  }
}
