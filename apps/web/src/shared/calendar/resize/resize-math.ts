import type { CalendarInterval, CalendarRect } from '../calendar-types';
import { ResizeDirection } from '../calendar-types';
import { distanceToMinutes, type GridScale } from '../geometry';
import { addMinutes } from '../intervals';

export interface ResizeRectOptions {
  direction: ResizeDirection;
  /** The event's box when the resize started. */
  initialRect: CalendarRect;
  /**
   * How far the pointer is past the dragged edge, in pixels: positive grows the
   * event (above the top edge or below the bottom edge), negative shrinks it.
   */
  pointerDistance: number;
  /** Pixels per row; the edge snaps to whole rows. */
  intervalHeight: number;
  /** Height of the whole grid in pixels; the edge can't leave it. */
  gridHeight: number;
  /** Shortest height a resize can shrink the event to, in pixels. */
  minHeight: number;
}

// Absorbs float error in pixel values, so 99.9999 px still counts as a whole 100 px row.
const EPSILON = 1e-6;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * The event's box while one edge is dragged, snapped to rows. The edge stops
 * at the grid and at `minHeight` rather than refusing the move, so a fast
 * pointer still reaches the limit; it only moves by whole rows, so the box and
 * `rectToInterval` stay in step. An event already shorter than `minHeight` may
 * keep its height but not shrink further.
 */
export const resizeRect = ({
  direction,
  initialRect,
  pointerDistance,
  intervalHeight,
  gridHeight,
  minHeight,
}: ResizeRectOptions): CalendarRect => {
  const wholeRows = (pixels: number) =>
    Math.max(0, Math.floor(pixels / intervalHeight + EPSILON)) * intervalHeight;

  const shortest = Math.min(minHeight, initialRect.height);
  const maxShrink = wholeRows(initialRect.height - shortest);
  const maxGrow =
    direction === ResizeDirection.Top
      ? wholeRows(initialRect.top)
      : wholeRows(gridHeight - initialRect.top - initialRect.height);

  const distance = clamp(
    Math.round(pointerDistance / intervalHeight) * intervalHeight,
    -maxShrink,
    maxGrow,
  );
  const height = initialRect.height + distance;

  return direction === ResizeDirection.Top
    ? { ...initialRect, top: initialRect.top - distance, height }
    : { ...initialRect, height };
};

export interface RectToIntervalOptions extends GridScale {
  rect: CalendarRect;
  initialRect: CalendarRect;
  initialInterval: CalendarInterval;
}

/** The event's times for a resized box: each edge moves by the rows its pixels moved. */
export const rectToInterval = ({
  rect,
  initialRect,
  initialInterval,
  ...scale
}: RectToIntervalOptions): CalendarInterval => {
  const topMinutes = distanceToMinutes(rect.top - initialRect.top, scale);
  const bottomMinutes = distanceToMinutes(
    rect.top + rect.height - initialRect.top - initialRect.height,
    scale,
  );

  return {
    start: addMinutes(initialInterval.start, topMinutes),
    end: addMinutes(initialInterval.end, bottomMinutes),
  };
};
