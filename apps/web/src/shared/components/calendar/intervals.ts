import {
  formatTime,
  checkIsRangeWithin,
  checkIsTimeRangeOverlapping,
} from '@practio/dates';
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
 * True if `target` lies inside `intervals` on the same day. Edges count as
 * inside, and intervals that touch count as one: 09–13 and 13–18 hold 12–14,
 * the same rule the API books by.
 */
export const checkIsIntervalInside = (
  target: CalendarInterval,
  intervals: CalendarInterval[],
): boolean =>
  checkIsRangeWithin(
    target,
    intervals.filter((slot) => slot.date === target.date),
  );

/**
 * True if `a` and `b` share some time on the same day. Intervals that only
 * touch (one ends when the other starts) do not intersect.
 */
export const checkIsIntersecting = (
  a: CalendarInterval,
  b: CalendarInterval,
): boolean => a.date === b.date && checkIsTimeRangeOverlapping(a, b);
