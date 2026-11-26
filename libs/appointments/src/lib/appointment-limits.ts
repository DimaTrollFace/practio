// Bounds every booking keeps, in minutes unless named otherwise.

/** The shortest appointment. */
export const MIN_DURATION_MINUTES = 5;

/** The longest appointment. */
export const MAX_DURATION_MINUTES = 8 * 60;

/** Starts and ends fall on multiples of this many minutes after midnight. */
export const TIME_GRID_MINUTES = 5;

/** How many months ahead of today an appointment may be booked. */
export const BOOKING_HORIZON_MONTHS = 12;

export interface MinuteRange {
  start: number;
  end: number;
}

/** True when the range lasts from MIN_DURATION_MINUTES to MAX_DURATION_MINUTES. */
export function checkIsDurationAllowed({ start, end }: MinuteRange): boolean {
  const duration = end - start;
  const isLongEnough = duration >= MIN_DURATION_MINUTES;
  const isShortEnough = duration <= MAX_DURATION_MINUTES;

  return isLongEnough && isShortEnough;
}

/** True when both the start and the end fall on the time grid. */
export function checkIsOnTimeGrid({ start, end }: MinuteRange): boolean {
  const isStartOnGrid = start % TIME_GRID_MINUTES === 0;
  const isEndOnGrid = end % TIME_GRID_MINUTES === 0;

  return isStartOnGrid && isEndOnGrid;
}
