import { describe, expect, it } from 'vitest';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { assertValidAppointmentTimes } from './appointment';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;
const DATE = '2026-11-23';

describe('assertValidAppointmentTimes', () => {
  it('accepts a start before the end', () => {
    expect(() =>
      assertValidAppointmentTimes({ date: DATE, start: at(9), end: at(9, 1) }),
    ).not.toThrow();
  });

  it.each([
    ['an equal start and end', at(9), at(9)],
    ['a start after the end', at(18), at(9)],
  ])('rejects %s', (_label, start, end) => {
    expect(() =>
      assertValidAppointmentTimes({ date: DATE, start, end }),
    ).toThrow(InvalidTimeRangeError);
  });
});
