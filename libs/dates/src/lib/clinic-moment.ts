// A moment on the clinic's wall clock.
export interface ClinicMoment {
  /** `YYYY-MM-DD`. */
  date: string;
  /** Minutes since midnight. */
  minutes: number;
}

/** True when something on `date` at `start` minutes begins before `now`. */
export function checkIsStartingBefore({
  at,
  now,
}: {
  at: { date: string; start: number };
  now: ClinicMoment;
}): boolean {
  // `YYYY-MM-DD` strings compare in calendar order.
  if (at.date !== now.date) return at.date < now.date;

  return at.start < now.minutes;
}
