import { describe, expect, it } from 'vitest';
import { InvalidDateRangeError } from '../errors/invalid-date-range.error';
import {
  assertValidPeriod,
  datesInPeriod,
  MAX_PERIOD_DAYS,
} from './calendar-period';

describe('assertValidPeriod', () => {
  it.each([
    ['one day', '2026-11-23', '2026-11-23'],
    [`${MAX_PERIOD_DAYS} days`, '2026-11-01', '2026-12-12'],
  ])('accepts %s', (_label, from, to) => {
    expect(() => assertValidPeriod({ from, to })).not.toThrow();
  });

  it.each([
    ['from after to', '2026-11-24', '2026-11-23'],
    [`${MAX_PERIOD_DAYS + 1} days`, '2026-11-01', '2026-12-13'],
  ])('rejects %s', (_label, from, to) => {
    expect(() => assertValidPeriod({ from, to })).toThrow(
      InvalidDateRangeError,
    );
  });
});

// Edge cases (month ends, DST) are covered by calendarDatesBetween in
// @practio/dates.
describe('datesInPeriod', () => {
  it('lists every date, both ends included', () => {
    expect(datesInPeriod({ from: '2026-11-23', to: '2026-11-25' })).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
    ]);
  });
});
