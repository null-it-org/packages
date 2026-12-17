import { CalendarDateTime, Time } from '@internationalized/date';
import { describe, expect, it } from 'vitest';
import { formValueToTime, timeToFormValue } from './formTime';

describe('time form values', () => {
  it('keeps midnight', () => {
    expect(timeToFormValue(new Time(0, 0, 0))).toBe('00:00:00');
    expect(formValueToTime('00:00:00')).toEqual(new Time(0, 0, 0));
  });

  it('leaves out the date of a value that has one', () => {
    expect(timeToFormValue(new CalendarDateTime(2026, 3, 15, 9, 30))).toBe('09:30:00');
  });

  it('accepts a time without seconds', () => {
    expect(formValueToTime('09:30')).toEqual(new Time(9, 30));
  });

  it.each([undefined, null, '', 'not a time', 930])('has no time for %s', value => {
    expect(formValueToTime(value)).toBeUndefined();
  });
});
