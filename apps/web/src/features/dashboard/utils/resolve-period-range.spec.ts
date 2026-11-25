import { dayjs } from '@practio/dates';
import { describe, expect, it } from 'vitest';
import { DashboardPeriod } from '../constants/dashboard-period';
import { resolvePeriodRange } from './resolve-period-range';

// A Wednesday; weeks start on Monday, as in the app's English locale.
const today = dayjs('2026-11-25').locale({
  ...dayjs.Ls.en,
  name: 'en-monday',
  weekStart: 1,
});

describe('resolvePeriodRange', () => {
  it.each([
    [DashboardPeriod.ThisWeek, '2026-11-23'],
    [DashboardPeriod.ThisMonth, '2026-11-01'],
    [DashboardPeriod.Last30Days, '2026-10-27'],
    [DashboardPeriod.Last90Days, '2026-08-28'],
    [DashboardPeriod.ThisYear, '2026-01-01'],
  ])('runs %s from %s up to today', (period, from) => {
    expect(resolvePeriodRange({ period, today })).toEqual({
      from,
      to: '2026-11-25',
    });
  });
});
