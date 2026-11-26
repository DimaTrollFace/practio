import { APPOINTMENT_STATUSES, AppointmentStatus } from '@practio/appointments';
import type { ReportOverview } from '../types/report-overview';
import { ChartBucket, toBucketStart } from './chart-bucket';

export interface StatusCountsBucket {
  /** The bucket's first date, `YYYY-MM-DD`: the day, or the week's Monday. */
  start: string;
  counts: Record<AppointmentStatus, number>;
}

type DailyStatusCounts = ReportOverview['appointmentsByDay'];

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

  for (const day of days) {
    const start = toBucketStart({ date: day.date, bucket });
    const existing = buckets.get(start);
    const target = existing ?? { start, counts: createCounts() };
    for (const { status, count } of day.counts) {
      target.counts[status] += count;
    }
    buckets.set(start, target);
  }

  return [...buckets.values()];
}
