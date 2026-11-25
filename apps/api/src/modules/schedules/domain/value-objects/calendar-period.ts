import { calendarDatesBetween, daysBetween } from '@practio/dates';
import { InvalidDateRangeError } from '../errors/invalid-date-range.error';
import { CalendarDate } from './calendar-date';

// Enough for a month view, which shows up to six weeks.
export const MAX_PERIOD_DAYS = 42;

// Clinic calendar days from `from` to `to`, both included.
export interface CalendarPeriod {
  from: CalendarDate;
  to: CalendarDate;
}

// A year, for totals that other contexts report on (a leap year has 366 days).
export const MAX_SUMMARY_PERIOD_DAYS = 366;

export function assertValidPeriod(
  period: CalendarPeriod,
  maxDays = MAX_PERIOD_DAYS,
): void {
  const days = daysBetween(period) + 1;
  const isTooShort = days < 1;
  const isTooLong = days > maxDays;
  if (isTooShort || isTooLong) {
    throw new InvalidDateRangeError(maxDays);
  }
}

// Every date of the period in order, both ends included.
export function datesInPeriod(period: CalendarPeriod): CalendarDate[] {
  return calendarDatesBetween(period);
}
