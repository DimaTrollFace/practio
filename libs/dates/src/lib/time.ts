import { TZDate } from '@date-fns/tz';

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

export interface TimeToDateOptions {
  /**
   * The calendar day, read from `date` in the runtime's local zone (its
   * year, month and day). Never mutated.
   */
  date: Date;
  /**
   * IANA zone whose clocks show `time`, e.g. `Europe/Kyiv`. Defaults to the
   * runtime's local zone. Throws a `RangeError` for an unknown zone.
   */
  timeZone?: string;
}

/**
 * The instant when clocks show `time` on the calendar day of `date`:
 * `('09:30', { date: 2026-11-19, timeZone: 'Europe/Kyiv' })` →
 * 2026-11-19T07:30:00.000Z. Accepts `HH:mm` or `HH:mm:ss`; seconds are dropped
 * as in `parseTime`. Throws a `RangeError` on an invalid time or zone.
 *
 * Daylight-saving edges follow `@date-fns/tz`: a time skipped by a
 * spring-forward gap moves back by the gap (Kyiv 03:30 → 02:30); a time
 * repeated by a fall-back overlap resolves to its later, standard-time
 * occurrence.
 */
export function timeToDate(
  time: string,
  { date, timeZone }: TimeToDateOptions,
): Date {
  const minutes = parseTime(time);
  const hours = Math.floor(minutes / 60);

  if (timeZone === undefined) {
    const result = new Date(date);
    result.setHours(hours, minutes % 60, 0, 0);

    return result;
  }

  const zoned = new TZDate(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    hours,
    minutes % 60,
    timeZone,
  );
  if (Number.isNaN(zoned.getTime())) {
    throw new RangeError(`Invalid time zone "${timeZone}"`);
  }

  return new Date(zoned.getTime());
}
