import { describe, expect, it } from 'vitest';
import { InvalidDateRangeError } from '../errors/invalid-date-range.error';
import { assertValidPeriod, MAX_PERIOD_DAYS } from './calendar-period';

describe('assertValidPeriod', () => {
  it.each([
    ['a single day', '2026-11-23', '2026-11-23'],
    ['a week', '2026-11-23', '2026-11-29'],
    ['six weeks', '2026-11-01', '2026-12-12'],
    ['a period across a DST change', '2026-03-25', '2026-04-05'],
  ])('accepts %s', (_label, from, to) => {
    expect(() => assertValidPeriod({ from, to })).not.toThrow();
  });

  it.each([
    ['an end before the start', '2026-11-24', '2026-11-23'],
    [`more than ${MAX_PERIOD_DAYS} days`, '2026-11-01', '2026-12-13'],
  ])('rejects %s', (_label, from, to) => {
    expect(() => assertValidPeriod({ from, to })).toThrow(
      InvalidDateRangeError,
    );
  });
});
