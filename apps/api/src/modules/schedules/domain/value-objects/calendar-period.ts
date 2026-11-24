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

export function assertValidPeriod(period: CalendarPeriod): void {
  const days = daysBetween(period) + 1;
  if (days < 1 || days > MAX_PERIOD_DAYS) {
    throw new InvalidDateRangeError(MAX_PERIOD_DAYS);
  }
}

// Every date of the period in order, both ends included.
export function datesInPeriod(period: CalendarPeriod): CalendarDate[] {
  return calendarDatesBetween(period);
}
