import type { CalendarInterval } from './calendar-types';

export const MINUTE_MS = 60_000;

export const addMinutes = (date: Date, minutes: number): Date =>
  new Date(date.getTime() + minutes * MINUTE_MS);

/** Whole minutes from `start` to `end`. */
export const durationInMinutes = ({ start, end }: CalendarInterval): number =>
  Math.round((end.getTime() - start.getTime()) / MINUTE_MS);

/** True if `target` lies inside one of `intervals`; touching edges count as inside. */
export const isIntervalInside = (
  target: CalendarInterval,
  intervals: CalendarInterval[],
): boolean =>
  intervals.some(
    (slot) =>
      target.start.getTime() >= slot.start.getTime() &&
      target.end.getTime() <= slot.end.getTime(),
  );

/**
 * True if `a` and `b` share some time. Intervals that only touch (one ends
 * when the other starts) do not intersect.
 */
export const intervalsIntersect = (
  a: CalendarInterval,
  b: CalendarInterval,
): boolean =>
  a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime();
