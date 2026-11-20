// Settings for e2e tests that send overlapping writes at the same time.
export const PARALLEL_REQUESTS = 20;
export const BURSTS = 5;

// Start times 09:00, 09:01, … one per request. With an end of 15:00 every
// pair of them overlaps.
export function overlappingStartTimes(): string[] {
  return Array.from(
    { length: PARALLEL_REQUESTS },
    (_, minute) => `09:${String(minute).padStart(2, '0')}`,
  );
}
