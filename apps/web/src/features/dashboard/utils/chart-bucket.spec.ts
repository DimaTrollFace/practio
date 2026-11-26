import { describe, expect, it } from 'vitest';
import {
  bucketDailyCounts,
  ChartBucket,
  chooseChartBucket,
  toWeekStart,
} from './chart-bucket';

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

describe('bucketDailyCounts', () => {
  const days = [
    // A Sunday: the end of the week of 16 November.
    { date: '2026-11-22', count: 2 },
    { date: '2026-11-23', count: 1 },
    { date: '2026-11-24', count: 3 },
  ];

  it('keeps one bucket per day', () => {
    expect(bucketDailyCounts({ days, bucket: ChartBucket.Day })).toEqual([
      { start: '2026-11-22', count: 2 },
      { start: '2026-11-23', count: 1 },
      { start: '2026-11-24', count: 3 },
    ]);
  });

  it('sums days per week', () => {
    expect(bucketDailyCounts({ days, bucket: ChartBucket.Week })).toEqual([
      { start: '2026-11-16', count: 2 },
      { start: '2026-11-23', count: 4 },
    ]);
  });
});
