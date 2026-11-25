/** How a KPI's value reads: a whole number, or a 0–1 fraction shown as percent. */
export enum KpiFormat {
  Count = 'count',
  Percent = 'percent',
}

export enum KpiTrend {
  Up = 'up',
  Down = 'down',
  Flat = 'flat',
}

export interface KpiChange {
  trend: KpiTrend;
  /** The change is in the good direction; false when flat. */
  isImprovement: boolean;
  /**
   * For counts, the change relative to the previous value (0.5 is +50%).
   * For percents, the difference in fractions (0.05 is +5 percentage points).
   */
  value: number;
}

interface ComputeKpiChangeArgs {
  current: number | null;
  previous: number | null;
  format: KpiFormat;
  isHigherBetter: boolean;
}

function toTrend(value: number): KpiTrend {
  if (value > 0) return KpiTrend.Up;
  if (value < 0) return KpiTrend.Down;

  return KpiTrend.Flat;
}

/**
 * How a KPI moved since the previous period. Null when there is nothing to
 * compare: a missing value, or a count that grew from zero.
 */
export function computeKpiChange({
  current,
  previous,
  format,
  isHigherBetter,
}: ComputeKpiChangeArgs): KpiChange | null {
  if (current === null) return null;
  if (previous === null) return null;

  const isCount = format === KpiFormat.Count;
  const isRelativeUndefined = isCount && previous === 0;
  if (isRelativeUndefined) return null;

  const difference = current - previous;
  const value = isCount ? difference / previous : difference;
  const trend = toTrend(value);
  const isGoodUp = isHigherBetter && trend === KpiTrend.Up;
  const isGoodDown = !isHigherBetter && trend === KpiTrend.Down;
  const isImprovement = isGoodUp || isGoodDown;

  return { trend, isImprovement, value };
}
