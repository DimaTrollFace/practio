import { AppointmentStatus, isPlacementLocked } from '@practio/appointments';
import {
  type ClinicMoment,
  isRangeWithin,
  startsBefore,
  type TimeRange,
  timeRangesOverlap,
} from '@practio/dates';
import { AppointmentInPastError } from '../errors/appointment-in-past.error';
import { AppointmentLockedError } from '../errors/appointment-locked.error';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { CalendarDate } from '../value-objects/calendar-date';
import { ClinicTime } from '../value-objects/clinic-time';

// When an appointment takes place: on `date`, from `start` (included) to `end`
// (excluded), in the clinic's wall-clock time. It stays within one day.
export interface AppointmentTimes {
  date: CalendarDate;
  start: ClinicTime;
  end: ClinicTime;
}

// What a booking holds besides its identity. Optional details are null when
// not given.
export interface AppointmentDetails extends AppointmentTimes {
  patientId: string;
  employeeId: string;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  cancellationReason: string | null;
}

// A patient booked with an employee. No status transition rules yet: any
// status may be set.
export interface Appointment extends AppointmentDetails {
  id: string;
}

export function assertValidAppointmentTimes(times: AppointmentTimes): void {
  if (times.start >= times.end) throw new InvalidTimeRangeError();
}

// The status rules are shared with the web calendar.
export { BLOCKING_STATUSES, blocksTime } from '@practio/appointments';

// Appointments that only touch (10–11 and 11–12) do not overlap.
export function appointmentsOverlap(
  a: AppointmentTimes,
  b: AppointmentTimes,
): boolean {
  return a.date === b.date && timeRangesOverlap(a, b);
}

// True when the times lie within the working intervals of their date.
// Intervals that touch count as one (09–13 and 13–18 cover 12–14).
export function fitsWorkingHours(
  times: AppointmentTimes,
  intervals: readonly TimeRange[],
): boolean {
  return isRangeWithin(times, intervals);
}

// Fields that say when and with whom the visit takes place.
const MOVE_FIELDS = [
  'date',
  'start',
  'end',
  'employeeId',
] as const satisfies readonly (keyof AppointmentTimes | 'employeeId')[];

/** True when the change puts the appointment at another time or with another employee. */
export function isMove(
  current: AppointmentDetails,
  updated: AppointmentDetails,
): boolean {
  return MOVE_FIELDS.some((field) => current[field] !== updated[field]);
}

/** Refuses times that start before `now`; a booking can't be made in the past. */
export function assertNotInPast(
  times: AppointmentTimes,
  now: ClinicMoment,
): void {
  if (startsBefore({ at: times, now })) throw new AppointmentInPastError();
}

// Completed, cancelled and no-show appointments record what happened, so
// they stay where they are.
export function assertMovable(current: AppointmentDetails): void {
  if (isPlacementLocked(current.status)) throw new AppointmentLockedError();
}
