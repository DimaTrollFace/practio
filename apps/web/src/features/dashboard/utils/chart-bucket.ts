import { dayjs, isoDayOfWeek } from '@practio/dates';

/** How many days a chart shows one bar per day for; longer goes by week. */
const MAX_DAILY_BUCKETS = 31;

export enum ChartBucket {
  Day = 'day',
  Week = 'week',
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface CountBucket {
  /** The bucket's first date, `YYYY-MM-DD`: the day, or the week's Monday. */
  start: string;
  count: number;
}

export function chooseChartBucket(days: number): ChartBucket {
  const isShort = days <= MAX_DAILY_BUCKETS;

  return isShort ? ChartBucket.Day : ChartBucket.Week;
}

/** The Monday of a date's ISO week; calendar dates are counted in UTC. */
export function toWeekStart(date: string): string {
  const daysSinceMonday = isoDayOfWeek(date) - 1;

  return dayjs.utc(date).subtract(daysSinceMonday, 'day').format('YYYY-MM-DD');
}

/** The bucket a date falls in: the date itself, or its week's Monday. */
export function toBucketStart({
  date,
  bucket,
}: {
  date: string;
  bucket: ChartBucket;
}): string {
  const isWeekly = bucket === ChartBucket.Week;

  return isWeekly ? toWeekStart(date) : date;
}

/** Daily counts as they are, or summed per ISO week (Monday first). */
export function bucketDailyCounts({
  days,
  bucket,
}: {
  days: readonly DailyCount[];
  bucket: ChartBucket;
}): CountBucket[] {
  const buckets = new Map<string, CountBucket>();
  for (const { date, count } of days) {
    const start = toBucketStart({ date, bucket });
    const existing = buckets.get(start);
    const total = (existing?.count ?? 0) + count;
    buckets.set(start, { start, count: total });
  }

  return [...buckets.values()];
}
