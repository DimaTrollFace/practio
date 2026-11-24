import type { TimeRange } from '@practio/dates';
import type { CalendarInterval, CalendarRect } from './calendar-types';
import { durationInMinutes } from './intervals';
import type { EventLane } from './layout';

const MINUTES_PER_DAY = 24 * 60;

export interface MakeIntervalsOptions {
  /** Minutes since midnight. */
  start: number;
  /** Minutes since midnight. */
  end: number;
  /** Minutes per interval. */
  step: number;
}

/**
 * Splits `start`–`end` into back-to-back rows of `step` minutes; the order of
 * `start` and `end` does not matter. Rows stay within one day: a last row that
 * would run past midnight ends at 24:00.
 */
export const makeIntervals = ({
  start,
  end,
  step,
}: MakeIntervalsOptions): TimeRange[] => {
  if (step <= 0) {
    throw new RangeError(`Invalid step ${step}, expected a positive number`);
  }
  const from = Math.max(0, Math.min(start, end));
  const to = Math.min(MINUTES_PER_DAY, Math.max(start, end));
  const result: TimeRange[] = [];

  for (let current = from; current < to; current += step) {
    result.push({
      start: current,
      end: Math.min(current + step, MINUTES_PER_DAY),
    });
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
  /** When the grid starts, in minutes since midnight. */
  gridStart: number;
  /** The event's column, counted from the inline start. */
  columnIndex: number;
  /** Width of one column in pixels. */
  columnWidth: number;
  /** The event's share of the column, when it overlaps others. */
  lane: EventLane;
}

/**
 * Where an event sits in the grid. Its top comes from its time of day, so an
 * event on any date lines up with the rows: columns may be different days.
 * Across the column it takes its lane.
 */
export const calculateEventRect = ({
  event,
  gridStart,
  columnIndex,
  columnWidth,
  lane,
  step,
  intervalHeight,
}: EventRectOptions): CalendarRect => {
  const offset = event.start - gridStart;
  const top = (offset / step) * intervalHeight;
  const height = (durationInMinutes(event) / step) * intervalHeight;
  const width = columnWidth / lane.count;
  const left = columnIndex * columnWidth + lane.index * width;

  return { top, height, left, width };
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
