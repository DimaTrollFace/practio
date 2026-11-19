// Half-open ranges of minutes within a day: `start` is included, `end` is not.

export interface TimeRange {
  /** Minutes since midnight, inclusive. */
  start: number;
  /** Minutes since midnight, exclusive. */
  end: number;
}

/** True when the ranges share at least one minute; ranges that only touch do not overlap. */
export function timeRangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return a.start < b.end && b.start < a.end;
}
