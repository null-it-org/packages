import { parseTime, Time } from '@internationalized/date';
import type { TimeValue } from 'reka-ui';

/** A time is kept in the form as `HH:MM:SS` */
export function timeToFormValue(value: TimeValue | null | undefined): string | undefined {
  return value ? new Time(value.hour, value.minute, value.second).toString() : undefined;
}

export function formValueToTime(value: unknown): Time | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  try {
    return parseTime(value);
  } catch {
    return undefined;
  }
}
