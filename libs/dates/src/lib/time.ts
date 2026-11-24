import { type Dayjs, dayjs } from './dayjs.js';

// Wall-clock times of day as `HH:mm` strings (24h) and as minutes since
// midnight. A time of day has no date and no time zone: `09:00` means 09:00 on
// the clock of whatever zone it is later combined with.

/** Matches `HH:mm`, 00:00 to 23:59. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// What parseTime reads: `HH:mm`, or `HH:mm:ss` as databases return it.
const PARSEABLE_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

/** Minutes in a clock day; also the exclusive end of a day, `24:00`. */
export const MINUTES_PER_DAY = 24 * 60;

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
  const isWholeMinute = Number.isInteger(minutes);
  const isInDay = minutes >= 0 && minutes < MINUTES_PER_DAY;
  if (!isWholeMinute || !isInDay) {
    throw new RangeError(`Invalid minutes of day ${minutes}`);
  }
  const hours = Math.floor(minutes / 60);

  return `${pad(hours)}:${pad(minutes % 60)}`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export interface AtTimeOptions {
  /** The calendar day, read as `YYYY-MM-DD` on its own clocks. */
  day: Dayjs;
  /** `HH:mm` or `HH:mm:ss`; seconds are dropped as in `parseTime`. */
  time: string;
  /** IANA zone whose clocks show `time`. Defaults to the runtime's zone. */
  timeZone?: string;
}

/**
 * The moment when the clocks of `timeZone` show `time` on `day`:
 * `{ day: 2026-11-19, time: '09:30', timeZone: 'Europe/Kyiv' }` →
 * 2026-11-19T07:30:00Z. Throws a `RangeError` on an invalid time or zone.
 *
 * Daylight-saving edges follow Day.js: a time skipped by a spring-forward gap
 * moves forward by the gap (Kyiv 03:30 → 04:30); a time repeated by a
 * fall-back overlap resolves to its later, standard-time occurrence.
 */
export function atTime({ day, time, timeZone }: AtTimeOptions): Dayjs {
  const local = `${day.format('YYYY-MM-DD')} ${formatTime(parseTime(time))}`;

  return timeZone === undefined
    ? dayjs(local, 'YYYY-MM-DD HH:mm', true)
    : dayjs.tz(local, 'YYYY-MM-DD HH:mm', timeZone);
}
