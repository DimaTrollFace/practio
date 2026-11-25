import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import {
  bucketStatusCounts,
  ChartBucket,
  chooseChartBucket,
  toWeekStart,
} from './bucket-status-counts';

function day(date: string, scheduled: number, completed = 0) {
  return {
    date,
    counts: [
      { status: AppointmentStatus.Scheduled, count: scheduled },
      { status: AppointmentStatus.Completed, count: completed },
    ],
  };
}

const ZERO = {
  [AppointmentStatus.Scheduled]: 0,
  [AppointmentStatus.Confirmed]: 0,
  [AppointmentStatus.Arrived]: 0,
  [AppointmentStatus.Completed]: 0,
  [AppointmentStatus.Cancelled]: 0,
  [AppointmentStatus.NoShow]: 0,
};

describe('chooseChartBucket', () => {
  it.each([
    [1, ChartBucket.Day],
    [31, ChartBucket.Day],
    [32, ChartBucket.Week],
    [366, ChartBucket.Week],
  ])('picks a bucket for %i days', (days, bucket) => {
    expect(chooseChartBucket(days)).toBe(bucket);
  });
});

describe('toWeekStart', () => {
  it.each([
    ['2026-11-23', '2026-11-23'],
    ['2026-11-25', '2026-11-23'],
    ['2026-11-29', '2026-11-23'],
    ['2026-03-01', '2026-02-23'],
  ])('puts %s in the week of %s', (date, start) => {
    expect(toWeekStart(date)).toBe(start);
  });
});

describe('bucketStatusCounts', () => {
  it('keeps one bucket per day', () => {
    const buckets = bucketStatusCounts({
      days: [day('2026-11-23', 1), day('2026-11-24', 2, 3)],
      bucket: ChartBucket.Day,
    });

    expect(buckets).toEqual([
      {
        start: '2026-11-23',
        counts: { ...ZERO, [AppointmentStatus.Scheduled]: 1 },
      },
      {
        start: '2026-11-24',
        counts: {
          ...ZERO,
          [AppointmentStatus.Scheduled]: 2,
          [AppointmentStatus.Completed]: 3,
        },
      },
    ]);
  });

  it('sums days per week, a partial first week included', () => {
    const buckets = bucketStatusCounts({
      days: [
        // A Sunday: the end of the week of 16 November.
        day('2026-11-22', 4),
        day('2026-11-23', 1),
        day('2026-11-29', 2, 1),
      ],
      bucket: ChartBucket.Week,
    });

    expect(buckets).toEqual([
      {
        start: '2026-11-16',
        counts: { ...ZERO, [AppointmentStatus.Scheduled]: 4 },
      },
      {
        start: '2026-11-23',
        counts: {
          ...ZERO,
          [AppointmentStatus.Scheduled]: 3,
          [AppointmentStatus.Completed]: 1,
        },
      },
    ]);
  });
});
