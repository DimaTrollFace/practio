import { APPOINTMENT_STATUSES, AppointmentStatus } from '@practio/appointments';
import { dayjs, isoDayOfWeek } from '@practio/dates';
import type { ReportOverview } from '../types/report-overview';

/** How many days a chart shows one bar per day for; longer goes by week. */
const MAX_DAILY_BUCKETS = 31;

export enum ChartBucket {
  Day = 'day',
  Week = 'week',
}

export interface StatusCountsBucket {
  /** The bucket's first date, `YYYY-MM-DD`: the day, or the week's Monday. */
  start: string;
  counts: Record<AppointmentStatus, number>;
}

type DailyStatusCounts = ReportOverview['appointmentsByDay'];

export function chooseChartBucket(days: number): ChartBucket {
  const isShort = days <= MAX_DAILY_BUCKETS;

  return isShort ? ChartBucket.Day : ChartBucket.Week;
}

/** The Monday of a date's ISO week; calendar dates are counted in UTC. */
export function toWeekStart(date: string): string {
  const daysSinceMonday = isoDayOfWeek(date) - 1;

  return dayjs.utc(date).subtract(daysSinceMonday, 'day').format('YYYY-MM-DD');
}

function createCounts(): Record<AppointmentStatus, number> {
  const entries = APPOINTMENT_STATUSES.map((status) => [status, 0] as const);

  return Object.fromEntries(entries) as Record<AppointmentStatus, number>;
}

/** The daily counts as they are, or summed per ISO week (Monday first). */
export function bucketStatusCounts({
  days,
  bucket,
}: {
  days: DailyStatusCounts;
  bucket: ChartBucket;
}): StatusCountsBucket[] {
  const buckets = new Map<string, StatusCountsBucket>();
  const isWeekly = bucket === ChartBucket.Week;

  for (const day of days) {
    const start = isWeekly ? toWeekStart(day.date) : day.date;
    const existing = buckets.get(start);
    const target = existing ?? { start, counts: createCounts() };
    for (const { status, count } of day.counts) {
      target.counts[status] += count;
    }
    buckets.set(start, target);
  }

  return [...buckets.values()];
}
