import { describe, expect, it } from 'vitest';
import {
  calendarDatesBetween,
  daysBetween,
  isCalendarDate,
  isoDayOfWeek,
} from './calendar-date.js';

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

describe('daysBetween', () => {
  it.each([
    ['the same day', '2026-11-23', '2026-11-23', 0],
    ['a later day', '2026-11-23', '2026-11-29', 6],
    ['an earlier day', '2026-11-24', '2026-11-23', -1],
    ['a leap year February', '2028-02-01', '2028-03-01', 29],
  ])('counts %s', (_label, from, to, days) => {
    expect(daysBetween({ from, to })).toBe(days);
  });
});

describe('calendarDatesBetween', () => {
  it('lists every date, both ends included', () => {
    expect(
      calendarDatesBetween({ from: '2026-11-23', to: '2026-11-25' }),
    ).toEqual(['2026-11-23', '2026-11-24', '2026-11-25']);
  });

  it('crosses a month end and a leap day', () => {
    expect(
      calendarDatesBetween({ from: '2028-02-28', to: '2028-03-01' }),
    ).toEqual(['2028-02-28', '2028-02-29', '2028-03-01']);
  });

  it('skips no day and repeats none across a DST change', () => {
    // Most of Europe moves its clocks on 2026-10-25.
    expect(
      calendarDatesBetween({ from: '2026-10-24', to: '2026-10-26' }),
    ).toEqual(['2026-10-24', '2026-10-25', '2026-10-26']);
  });

  it('is empty when to is before from', () => {
    expect(
      calendarDatesBetween({ from: '2026-11-24', to: '2026-11-23' }),
    ).toEqual([]);
  });
});

describe('isoDayOfWeek', () => {
  it.each([
    ['2026-11-23', 1],
    ['2026-11-28', 6],
    ['2026-11-29', 7],
  ])('%s is day %i', (date, dayOfWeek) => {
    expect(isoDayOfWeek(date)).toBe(dayOfWeek);
  });
});
