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
  // The pattern fixes the shape and the month; the day still needs checking.
  if (typeof value !== 'string' || !CALENDAR_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);

  return year >= 1 && day <= daysInMonth({ year, month });
}

// Counted by hand: date libraries read years below 100 as 19xx.
function daysInMonth({ year, month }: { year: number; month: number }): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

    return isLeap ? 29 : 28;
  }

  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}
