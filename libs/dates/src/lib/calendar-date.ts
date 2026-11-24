import type { DayOfWeek } from './day-of-week.js';
import { dayjs } from './dayjs.js';

// Calendar days as `YYYY-MM-DD` strings. A calendar day has no time and no
// time zone: `2026-11-21` is that day on the clock of whatever zone it is
// later combined with.

/** Matches the shape `YYYY-MM-DD`; `isCalendarDate` also checks the day exists. */
export const CALENDAR_DATE_PATTERN =
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/**
 * True for a `YYYY-MM-DD` string naming a real day (`2026-02-30` is not)
 * from year 1 on (Postgres has no year 0).
 */
export function isCalendarDate(value: unknown): value is string {
  // The pattern fixes the shape and the month; the day still needs checking.
  if (typeof value !== 'string' || !CALENDAR_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);

  const isValidYear = year >= 1;
  const isFittingMonth = day <= daysInMonth({ year, month });

  return isValidYear && isFittingMonth;
}

// Counted by hand: date libraries read years below 100 as 19xx.
function daysInMonth({ year, month }: { year: number; month: number }): number {
  if (month === 2) {
    const isCommonLeap = year % 4 === 0 && year % 100 !== 0;
    const isCenturyLeap = year % 400 === 0;
    const isLeap = isCommonLeap || isCenturyLeap;

    return isLeap ? 29 : 28;
  }

  const isShortMonth = [4, 6, 9, 11].includes(month);

  return isShortMonth ? 30 : 31;
}

// Calendar days from `from` to `to`, both included.
export interface CalendarDateRange {
  from: string;
  to: string;
}

// The math below reads each day at midnight UTC: a calendar day has no zone,
// and in UTC every day is 24 hours long, whatever DST does to the clinic.

/** Whole days from `from` to `to`: 0 for the same day, negative when `to` is earlier. */
export function daysBetween({ from, to }: CalendarDateRange): number {
  return dayjs.utc(to).diff(dayjs.utc(from), 'day');
}

/** Every `YYYY-MM-DD` from `from` to `to`, both included; empty when `to` is earlier. */
export function calendarDatesBetween(range: CalendarDateRange): string[] {
  const first = dayjs.utc(range.from);
  const count = daysBetween(range) + 1;

  return Array.from({ length: Math.max(count, 0) }, (_, index) =>
    first.add(index, 'day').format('YYYY-MM-DD'),
  );
}

/** ISO day of the week of a `YYYY-MM-DD` date: Monday is 1, Sunday is 7. */
export function isoDayOfWeek(date: string): DayOfWeek {
  return dayjs.utc(date).isoWeekday() as DayOfWeek;
}
