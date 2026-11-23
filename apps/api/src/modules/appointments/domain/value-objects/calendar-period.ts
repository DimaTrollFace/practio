import { InvalidDateRangeError } from '../errors/invalid-date-range.error';
import { CalendarDate } from './calendar-date';

// Enough for a month view, which shows up to six weeks.
export const MAX_PERIOD_DAYS = 42;

// Clinic calendar days from `from` to `to`, both included.
export interface CalendarPeriod {
  from: CalendarDate;
  to: CalendarDate;
}

export function assertValidPeriod({ from, to }: CalendarPeriod): void {
  const days = (toUtcMs(to) - toUtcMs(from)) / DAY_MS + 1;
  if (days < 1 || days > MAX_PERIOD_DAYS) {
    throw new InvalidDateRangeError(MAX_PERIOD_DAYS);
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Midnight UTC of the day, so every day is exactly DAY_MS long.
function toUtcMs(date: CalendarDate): number {
  const [year, month, day] = date.split('-').map(Number);

  return Date.UTC(year, month - 1, day);
}
