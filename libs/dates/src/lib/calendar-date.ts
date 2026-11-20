import { isValid, parse } from 'date-fns';

// Calendar days as `YYYY-MM-DD` strings. A calendar day has no time and no
// time zone: `2026-11-21` is that day on the clock of whatever zone it is
// later combined with.

/** Matches the shape `YYYY-MM-DD`; `isCalendarDate` also checks the day exists. */
export const CALENDAR_DATE_PATTERN =
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/**
 * True for a `YYYY-MM-DD` string naming a real day (`2026-02-30` is not)
 * from year 1 on (Postgres has no year 0).
 */
export function isCalendarDate(value: unknown): value is string {
  // The pattern fixes the shape: date-fns `yyyy` also takes 1 to 4 digits.
  if (typeof value !== 'string' || !CALENDAR_DATE_PATTERN.test(value)) {
    return false;
  }
  // Every field is given, so the reference date fills nothing in. Local time
  // is fine: this only asks whether the day exists.
  const date = parse(value, 'yyyy-MM-dd', new Date(0));

  return isValid(date) && date.getFullYear() >= 1;
}
