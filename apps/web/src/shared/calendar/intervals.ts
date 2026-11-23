import { formatTime, timeRangesOverlap } from '@practio/dates';
import type { CalendarInterval } from './calendar-types';

const MINUTES_PER_DAY = 24 * 60;

/**
 * `570` → `'09:30'`, like `formatTime`, but an end at midnight reads `'24:00'`:
 * an interval's end is exclusive and may be the end of the day.
 */
export const formatClockTime = (minutes: number): string =>
  minutes === MINUTES_PER_DAY ? '24:00' : formatTime(minutes);

/** Minutes from `start` to `end`. */
export const durationInMinutes = ({ start, end }: CalendarInterval): number =>
  end - start;

/**
 * True if `target` lies inside one of `intervals` on the same day; touching
 * edges count as inside.
 */
export const isIntervalInside = (
  target: CalendarInterval,
  intervals: CalendarInterval[],
): boolean =>
  intervals.some(
    (slot) =>
      target.date === slot.date &&
      target.start >= slot.start &&
      target.end <= slot.end,
  );

/**
 * True if `a` and `b` share some time on the same day. Intervals that only
 * touch (one ends when the other starts) do not intersect.
 */
export const intervalsIntersect = (
  a: CalendarInterval,
  b: CalendarInterval,
): boolean => a.date === b.date && timeRangesOverlap(a, b);
