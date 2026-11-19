// Wall-clock times of day as `HH:mm` strings (24h) and as minutes since
// midnight. A time of day has no date and no time zone: `09:00` means 09:00 on
// the clock of whatever zone it is later combined with.

/** Matches `HH:mm`, 00:00 to 23:59. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// What parseTime reads: `HH:mm`, or `HH:mm:ss` as databases return it.
const PARSEABLE_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const MINUTES_PER_DAY = 24 * 60;

/**
 * `'09:30'` or `'09:30:00'` → `570`. Seconds are dropped: the result is whole
 * minutes. Throws on anything that is not `HH:mm` or `HH:mm:ss`.
 */
export function parseTime(value: string): number {
  if (!PARSEABLE_TIME_PATTERN.test(value)) {
    throw new RangeError(`Invalid time "${value}", expected HH:mm or HH:mm:ss`);
  }
  const [hours, minutes] = value.split(':').map(Number);

  return hours * 60 + minutes;
}

/** `570` → `'09:30'`. Throws outside 0–1439. */
export function formatTime(minutes: number): string {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes >= MINUTES_PER_DAY) {
    throw new RangeError(`Invalid minutes of day ${minutes}`);
  }
  const hours = Math.floor(minutes / 60);

  return `${pad(hours)}:${pad(minutes % 60)}`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
