import { calendarDatesBetween, dayjs, daysBetween } from '@practio/dates';
import { InvalidReportPeriodError } from '../errors/invalid-report-period.error';

// A year, leap years included.
export const MAX_REPORT_DAYS = 366;

// Clinic calendar days from `from` to `to`, both included, `YYYY-MM-DD`.
export interface ReportPeriod {
  from: string;
  to: string;
}

export function assertValidReportPeriod(period: ReportPeriod): void {
  const days = countReportDays(period);
  const isTooShort = days < 1;
  const isTooLong = days > MAX_REPORT_DAYS;
  if (isTooShort || isTooLong) {
    throw new InvalidReportPeriodError(MAX_REPORT_DAYS);
  }
}

export function countReportDays(period: ReportPeriod): number {
  return daysBetween(period) + 1;
}

/** Every date of the period in order, both ends included. */
export function datesInReportPeriod(period: ReportPeriod): string[] {
  return calendarDatesBetween(period);
}

/** The period of the same length that ends the day before this one starts. */
export function previousReportPeriod(period: ReportPeriod): ReportPeriod {
  const days = countReportDays(period);
  // Calendar days have no zone: count them in UTC, as @practio/dates does.
  const start = dayjs.utc(period.from);
  const from = start.subtract(days, 'day').format('YYYY-MM-DD');
  const to = start.subtract(1, 'day').format('YYYY-MM-DD');

  return { from, to };
}
