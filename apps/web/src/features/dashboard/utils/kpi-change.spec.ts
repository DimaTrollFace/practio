import { describe, expect, it } from 'vitest';
import { computeKpiChange, KpiFormat, KpiTrend } from './kpi-change';

describe('computeKpiChange', () => {
  it('gives a count change relative to the previous value', () => {
    expect(
      computeKpiChange({
        current: 15,
        previous: 10,
        format: KpiFormat.Count,
        isHigherBetter: true,
      }),
    ).toEqual({ trend: KpiTrend.Up, isImprovement: true, value: 0.5 });
  });

  it('gives a percent change in points', () => {
    const change = computeKpiChange({
      current: 0.1,
      previous: 0.25,
      format: KpiFormat.Percent,
      isHigherBetter: false,
    });

    expect(change?.trend).toBe(KpiTrend.Down);
    expect(change?.isImprovement).toBe(true);
    expect(change?.value).toBeCloseTo(-0.15);
  });

  it('counts a rise as worse when lower is better', () => {
    expect(
      computeKpiChange({
        current: 0.3,
        previous: 0.2,
        format: KpiFormat.Percent,
        isHigherBetter: false,
      })?.isImprovement,
    ).toBe(false);
  });

  it('is flat and not an improvement when nothing changed', () => {
    expect(
      computeKpiChange({
        current: 4,
        previous: 4,
        format: KpiFormat.Count,
        isHigherBetter: true,
      }),
    ).toEqual({ trend: KpiTrend.Flat, isImprovement: false, value: 0 });
  });

  it.each([
    ['the current value is missing', null, 0.2, KpiFormat.Percent],
    ['the previous value is missing', 0.2, null, KpiFormat.Percent],
    ['a count grew from zero', 5, 0, KpiFormat.Count],
  ])('is null when %s', (_label, current, previous, format) => {
    expect(
      computeKpiChange({ current, previous, format, isHigherBetter: true }),
    ).toBeNull();
  });
});
