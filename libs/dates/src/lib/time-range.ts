// Half-open ranges of minutes within a day: `start` is included, `end` is not.

export interface TimeRange {
  /** Minutes since midnight, inclusive. */
  start: number;
  /** Minutes since midnight, exclusive. */
  end: number;
}

/** True when the ranges share at least one minute; ranges that only touch do not overlap. */
export function checkIsTimeRangeOverlapping(
  a: TimeRange,
  b: TimeRange,
): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * The ranges sorted by start, with ranges that overlap or touch joined into
 * one: 09–13 and 13–18 become 09–18.
 */
export function mergeTouchingRanges(ranges: readonly TimeRange[]): TimeRange[] {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const merged: TimeRange[] = [];
  for (const { start, end } of sorted) {
    const last = merged.at(-1);
    const isTouchingLast = last !== undefined && start <= last.end;
    if (isTouchingLast) {
      last.end = Math.max(last.end, end);
      continue;
    }
    merged.push({ start, end });
  }

  return merged;
}

/**
 * True when `target` lies inside the ranges, which count as one where they
 * touch: 09–13 and 13–18 hold 12–14. Edges count as inside.
 */
export function checkIsRangeWithin(
  target: TimeRange,
  ranges: readonly TimeRange[],
): boolean {
  return mergeTouchingRanges(ranges).some(
    (range) => range.start <= target.start && target.end <= range.end,
  );
}
