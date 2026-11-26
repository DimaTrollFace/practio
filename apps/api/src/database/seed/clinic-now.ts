import { dayjs } from '@practio/dates';

// The moment the seed runs, on the clinic's wall clock. Demo dates are placed
// relative to it, so the calendar and dashboard show data around today.
export interface ClinicNow {
  /** `YYYY-MM-DD` */
  date: string;
  /** `HH:mm` */
  time: string;
}

export function readClinicNow(timeZone: string): ClinicNow {
  const now = dayjs().tz(timeZone);
  const date = now.format('YYYY-MM-DD');
  const time = now.format('HH:mm');

  return { date, time };
}

interface ShiftDateInput {
  /** `YYYY-MM-DD` */
  date: string;
  /** Negative goes back. */
  days: number;
}

/** A calendar date moved by whole days. */
export function shiftDate({ date, days }: ShiftDateInput): string {
  return dayjs.utc(date).add(days, 'day').format('YYYY-MM-DD');
}

interface ClinicMomentInput {
  /** `YYYY-MM-DD` */
  date: string;
  /** `HH:mm` */
  time: string;
  timeZone: string;
}

/** The instant a clinic date and wall-clock time stand for. */
export function toClinicInstant({
  date,
  time,
  timeZone,
}: ClinicMomentInput): Date {
  return dayjs.tz(`${date} ${time}`, timeZone).toDate();
}
