import {
  AppointmentStatus,
  checkIsCancellationReasonValid,
  checkIsCreatableStatus,
  checkIsDeletable,
  checkIsDetailsEditable,
  checkIsDurationAllowed,
  checkIsOnTimeGrid,
  checkIsPlacementLocked,
  checkIsStatusTimely,
  checkIsTransitionAllowed,
  checkIsWithinBookingHorizon,
} from '@practio/appointments';
import {
  type ClinicMoment,
  checkIsRangeWithin,
  checkIsStartingBefore,
  type TimeRange,
  checkIsTimeRangeOverlapping,
} from '@practio/dates';
import { AppointmentInPastError } from '../errors/appointment-in-past.error';
import { AppointmentLockedError } from '../errors/appointment-locked.error';
import { AppointmentNotDeletableError } from '../errors/appointment-not-deletable.error';
import { CancellationReasonRequiredError } from '../errors/cancellation-reason-required.error';
import { InvalidDurationError } from '../errors/invalid-duration.error';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { OffTimeGridError } from '../errors/off-time-grid.error';
import { StatusNotAllowedNowError } from '../errors/status-not-allowed-now.error';
import { StatusNotCreatableError } from '../errors/status-not-creatable.error';
import { StatusTransitionNotAllowedError } from '../errors/status-transition-not-allowed.error';
import { TooFarAheadError } from '../errors/too-far-ahead.error';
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

// A patient booked with an employee. Which status may follow which is in
// @practio/appointments (checkIsTransitionAllowed).
export interface Appointment extends AppointmentDetails {
  id: string;
}

export function assertValidAppointmentTimes(times: AppointmentTimes): void {
  if (times.start >= times.end) throw new InvalidTimeRangeError();
}

// The status rules are shared with the web calendar.
export { BLOCKING_STATUSES, checkIsBlockingTime } from '@practio/appointments';

// Appointments that only touch (10–11 and 11–12) do not overlap.
export function checkIsAppointmentOverlapping(
  a: AppointmentTimes,
  b: AppointmentTimes,
): boolean {
  return a.date === b.date && checkIsTimeRangeOverlapping(a, b);
}

// True when the times lie within the working intervals of their date.
// Intervals that touch count as one (09–13 and 13–18 cover 12–14).
export function checkIsWithinWorkingHours(
  times: AppointmentTimes,
  intervals: readonly TimeRange[],
): boolean {
  return checkIsRangeWithin(times, intervals);
}

// Fields that say when and with whom the visit takes place.
const MOVE_FIELDS = [
  'date',
  'start',
  'end',
  'employeeId',
] as const satisfies readonly (keyof AppointmentTimes | 'employeeId')[];

/** True when the change puts the appointment at another time or with another employee. */
export function checkIsMove(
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
  if (checkIsStartingBefore({ at: times, now }))
    throw new AppointmentInPastError();
}

// Completed, cancelled and no-show appointments record what happened, so
// they stay where they are.
export function assertMovable(current: AppointmentDetails): void {
  if (checkIsPlacementLocked(current.status))
    throw new AppointmentLockedError();
}

/** Refuses a status change that the lifecycle does not allow. */
export function assertTransitionAllowed({
  from,
  to,
}: {
  from: AppointmentStatus;
  to: AppointmentStatus;
}): void {
  const isAllowed = checkIsTransitionAllowed({ from, to });
  if (!isAllowed) throw new StatusTransitionNotAllowedError();
}

/** A new appointment is for a visit that has not happened yet. */
export function assertCreatableStatus(status: AppointmentStatus): void {
  const isCreatable = checkIsCreatableStatus(status);
  if (!isCreatable) throw new StatusNotCreatableError();
}

/** Refuses a status that does not fit `now`; see checkIsStatusTimely. */
export function assertStatusTimely({
  status,
  times,
  now,
}: {
  status: AppointmentStatus;
  times: AppointmentTimes;
  now: ClinicMoment;
}): void {
  const isTimely = checkIsStatusTimely({ status, slot: times, now });
  if (!isTimely) throw new StatusNotAllowedNowError();
}

/** A cancelled appointment says why. */
export function assertCancellationReason(details: AppointmentDetails): void {
  const isValid = checkIsCancellationReasonValid(details);
  if (!isValid) throw new CancellationReasonRequiredError();
}

/** Drops the cancellation reason from an appointment that is not cancelled. */
export function clearStaleCancellationReason<T extends AppointmentDetails>(
  details: T,
): T {
  const isCancelled = details.status === AppointmentStatus.Cancelled;
  if (isCancelled) return details;

  return { ...details, cancellationReason: null };
}

/** Only bookings whose visit has not begun may be deleted. */
export function assertDeletable(current: AppointmentDetails): void {
  const isDeletable = checkIsDeletable(current.status);
  if (!isDeletable) throw new AppointmentNotDeletableError();
}

/** Refuses a change to a field the current status has locked. */
export function assertDetailsEditable({
  current,
  updated,
}: {
  current: AppointmentDetails;
  updated: AppointmentDetails;
}): void {
  const isEditable = checkIsDetailsEditable({ current, updated });
  if (!isEditable) throw new AppointmentLockedError();
}

/**
 * Refuses times that break the booking limits: the duration, the time grid,
 * and how far ahead of `now` it may be booked.
 */
export function assertWithinLimits({
  times,
  now,
}: {
  times: AppointmentTimes;
  now: ClinicMoment;
}): void {
  const isDurationAllowed = checkIsDurationAllowed(times);
  if (!isDurationAllowed) throw new InvalidDurationError();

  const isOnTimeGrid = checkIsOnTimeGrid(times);
  if (!isOnTimeGrid) throw new OffTimeGridError();

  const isWithinHorizon = checkIsWithinBookingHorizon({
    date: times.date,
    now,
  });
  if (!isWithinHorizon) throw new TooFarAheadError();
}
