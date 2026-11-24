import { type ClinicMoment } from '@practio/dates';

export const CLINIC_CLOCK = Symbol('CLINIC_CLOCK');

export interface ClinicClock {
  /** The date and time now on the clinic's wall clock, in its time zone. */
  now(): Promise<ClinicMoment>;
}
