import { DAYS_OF_WEEK, type DayOfWeek } from '@practio/dates';

export interface WeekdayHourCount {
  dayOfWeek: DayOfWeek;
  hour: number;
  count: number;
}

export interface HeatmapCell {
  hour: number;
  count: number;
  /** 0 for no appointments, then 1 (fewest) to HEATMAP_LEVELS (most). */
  level: number;
}

export interface HeatmapRow {
  dayOfWeek: DayOfWeek;
  cells: HeatmapCell[];
}

export interface Heatmap {
  /** Every hour shown, in order. */
  hours: number[];
  /** Monday to Sunday. */
  rows: HeatmapRow[];
  max: number;
}

export const HEATMAP_LEVELS = 5;

// A typical clinic day, shown even when the data is sparse, so the grid
// keeps its shape from period to period.
const DEFAULT_FIRST_HOUR = 8;
const DEFAULT_LAST_HOUR = 18;

function toLevel({ count, max }: { count: number; max: number }): number {
  if (count === 0) return 0;

  return Math.ceil((count / max) * HEATMAP_LEVELS);
}

/** The weekday × hour grid: every weekday, and every hour with data or in a typical day. */
export function buildHeatmap(counts: readonly WeekdayHourCount[]): Heatmap {
  const dataHours = counts.map(({ hour }) => hour);
  const firstHour = Math.min(DEFAULT_FIRST_HOUR, ...dataHours);
  const lastHour = Math.max(DEFAULT_LAST_HOUR, ...dataHours);
  const hours = Array.from(
    { length: lastHour - firstHour + 1 },
    (_, index) => firstHour + index,
  );
  const max = Math.max(0, ...counts.map(({ count }) => count));
  const byKey = new Map(
    counts.map(({ dayOfWeek, hour, count }) => [`${dayOfWeek}:${hour}`, count]),
  );

  const rows = DAYS_OF_WEEK.map((dayOfWeek) => ({
    dayOfWeek,
    cells: hours.map((hour) => {
      const count = byKey.get(`${dayOfWeek}:${hour}`) ?? 0;
      const level = toLevel({ count, max });

      return { hour, count, level };
    }),
  }));

  return { hours, rows, max };
}
