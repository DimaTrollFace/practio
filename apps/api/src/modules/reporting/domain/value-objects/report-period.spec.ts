import { describe, expect, it } from 'vitest';
import { InvalidReportPeriodError } from '../errors/invalid-report-period.error';
import { assertValidReportPeriod, previousReportPeriod } from './report-period';

describe('previousReportPeriod', () => {
  it('is the week before a week', () => {
    expect(
      previousReportPeriod({ from: '2026-11-23', to: '2026-11-29' }),
    ).toEqual({ from: '2026-11-16', to: '2026-11-22' });
  });

  it('is the day before a single day', () => {
    expect(
      previousReportPeriod({ from: '2026-03-01', to: '2026-03-01' }),
    ).toEqual({ from: '2026-02-28', to: '2026-02-28' });
  });

  it('has as many days as the period, across a month end', () => {
    expect(
      previousReportPeriod({ from: '2026-11-01', to: '2026-11-30' }),
    ).toEqual({ from: '2026-10-02', to: '2026-10-31' });
  });
});

describe('assertValidReportPeriod', () => {
  it('accepts a whole leap year', () => {
    expect(() =>
      assertValidReportPeriod({ from: '2028-01-01', to: '2028-12-31' }),
    ).not.toThrow();
  });

  it.each([
    ['ends before it starts', '2026-11-24', '2026-11-23'],
    ['spans more than 366 days', '2026-01-01', '2027-01-02'],
  ])('rejects a period that %s', (_label, from, to) => {
    expect(() => assertValidReportPeriod({ from, to })).toThrow(
      InvalidReportPeriodError,
    );
  });
});
