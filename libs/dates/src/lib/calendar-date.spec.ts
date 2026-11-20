import { describe, expect, it } from 'vitest';
import { isCalendarDate } from './calendar-date.js';

describe('isCalendarDate', () => {
  it.each([
    '2026-11-21',
    '2026-01-01',
    '2026-12-31',
    '2028-02-29',
    '0026-01-01',
    '0001-01-01',
    '9999-12-31',
  ])(
    'accepts %s',
    (value) => {
      expect(isCalendarDate(value)).toBe(true);
    },
  );

  it.each([
    ['a day that does not exist', '2026-02-30'],
    ['February 29 outside a leap year', '2026-02-29'],
    ['month 13', '2026-13-01'],
    ['day 0', '2026-01-00'],
    ['year 0', '0000-01-01'],
    ['missing padding', '2026-1-5'],
    ['a date with a time', '2026-11-21T09:00'],
    ['an empty string', ''],
    ['a number', 20261121],
  ])('rejects %s', (_label, value) => {
    expect(isCalendarDate(value)).toBe(false);
  });
});
