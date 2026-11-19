// ISO-8601 days of the week: Monday is 1, Sunday is 7.

export const DayOfWeek = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
} as const;

export type DayOfWeek = (typeof DayOfWeek)[keyof typeof DayOfWeek];

export const DAYS_OF_WEEK: readonly DayOfWeek[] = Object.values(DayOfWeek);

export function isDayOfWeek(value: unknown): value is DayOfWeek {
  return DAYS_OF_WEEK.includes(value as DayOfWeek);
}
