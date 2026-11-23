import { dayjs } from '@practio/dates';
import type { CalendarInterval, CalendarRect } from './calendar-types';
import { addMinutes, durationInMinutes } from './intervals';

/** Minutes since midnight on the clocks of `timeZone` (the runtime's zone if undefined). */
export const minutesOfDay = (date: Date, timeZone: string | undefined) => {
  const value = timeZone === undefined ? dayjs(date) : dayjs(date).tz(timeZone);

  return value.hour() * 60 + value.minute();
};

export interface MakeIntervalsOptions {
  start: Date;
  end: Date;
  /** Minutes per interval. */
  step: number;
}

/** Splits `start`–`end` into back-to-back intervals of `step` minutes; the order of `start` and `end` does not matter. */
export const makeIntervals = ({
  start,
  end,
  step,
}: MakeIntervalsOptions): CalendarInterval[] => {
  if (step <= 0) {
    throw new RangeError(`Invalid step ${step}, expected a positive number`);
  }
  const from = Math.min(start.getTime(), end.getTime());
  const to = Math.max(start.getTime(), end.getTime());
  const result: CalendarInterval[] = [];

  for (let current = new Date(from); current.getTime() < to; ) {
    const next = addMinutes(current, step);
    result.push({ start: current, end: next });
    current = next;
  }

  return result;
};

export interface GridScale {
  /** Minutes per row. */
  step: number;
  /** Pixels per row. */
  intervalHeight: number;
}

/** Pixels → minutes, snapped to whole rows. */
export const distanceToMinutes = (
  distance: number,
  { step, intervalHeight }: GridScale,
): number => Math.round(distance / intervalHeight) * step;

export interface EventRectOptions extends GridScale {
  event: CalendarInterval;
  /** When the grid starts; only its time of day is used. */
  gridStart: Date;
  /** The event's column, counted from the inline start. */
  columnIndex: number;
  /** Width of one column in pixels. */
  columnWidth: number;
  timeZone: string | undefined;
}

/**
 * Where an event sits in the grid. Its top comes from its time of day, so an
 * event on any date lines up with the rows: columns may be different days.
 */
export const calculateEventRect = ({
  event,
  gridStart,
  columnIndex,
  columnWidth,
  step,
  intervalHeight,
  timeZone,
}: EventRectOptions): CalendarRect => {
  const offset =
    minutesOfDay(event.start, timeZone) - minutesOfDay(gridStart, timeZone);

  return {
    top: (offset / step) * intervalHeight,
    height: (durationInMinutes(event) / step) * intervalHeight,
    left: columnIndex * columnWidth,
    width: columnWidth,
  };
};

export interface CellWidthOptions {
  /** Width of the whole calendar row in pixels. */
  rowWidth: number;
  /** Width of the time column in pixels. */
  intervalWidth: number;
  columnCount: number;
}

/** Splits the row left after the time column evenly between the columns. */
export const calculateColumnWidth = ({
  rowWidth,
  intervalWidth,
  columnCount,
}: CellWidthOptions): number =>
  columnCount > 0 ? Math.max(0, rowWidth - intervalWidth) / columnCount : 0;
