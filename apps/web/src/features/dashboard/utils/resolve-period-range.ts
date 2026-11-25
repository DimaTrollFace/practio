import type { Dayjs } from '@practio/dates';
import { DashboardPeriod } from '../constants/dashboard-period';

/** Clinic calendar days, both included, `YYYY-MM-DD`. */
export interface PeriodRange {
  from: string;
  to: string;
}

interface ResolvePeriodRangeArgs {
  period: DashboardPeriod;
  /** Today on the clinic's clocks, in the app's locale (it sets the week start). */
  today: Dayjs;
}

const DATE_FORMAT = 'YYYY-MM-DD';

function startOf({ period, today }: ResolvePeriodRangeArgs): Dayjs {
  switch (period) {
    case DashboardPeriod.ThisWeek:
      return today.startOf('week');
    case DashboardPeriod.ThisMonth:
      return today.startOf('month');
    case DashboardPeriod.Last30Days:
      return today.subtract(29, 'day');
    case DashboardPeriod.Last90Days:
      return today.subtract(89, 'day');
    case DashboardPeriod.ThisYear:
      return today.startOf('year');
  }
}

/** The dates a period stands for: up to today, never into the future. */
export function resolvePeriodRange(args: ResolvePeriodRangeArgs): PeriodRange {
  const from = startOf(args).format(DATE_FORMAT);
  const to = args.today.format(DATE_FORMAT);

  return { from, to };
}
