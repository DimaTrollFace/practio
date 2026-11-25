/**
 * Minutes per calendar row the clinic may choose. Each divides an hour, so
 * the rows always fall on round times.
 */
export const CALENDAR_STEP_MINUTES = [5, 10, 15, 20, 30, 60] as const;

export type CalendarStepMinutes = (typeof CALENDAR_STEP_MINUTES)[number];
