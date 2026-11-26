import {
  type ClinicMoment,
  checkIsStartingBefore,
  dayjs,
} from '@practio/dates';
import { BOOKING_HORIZON_MONTHS } from './appointment-limits.js';
import {
  AppointmentStatus,
  checkIsPlacementLocked,
} from './appointment-status.js';

// When an appointment takes place: on `date` (`YYYY-MM-DD`), from `start` to
// `end`, in minutes since midnight of clinic wall-clock time.
export interface AppointmentSlot {
  date: string;
  start: number;
  end: number;
}

// The fields of an appointment the rules look at, on the server and in the web.
export interface AppointmentRecord extends AppointmentSlot {
  status: AppointmentStatus;
  patientId: string;
  employeeId: string;
  reason: string | null;
  notes: string | null;
  cancellationReason: string | null;
}

const RECORD_FIELDS = [
  'status',
  'patientId',
  'employeeId',
  'date',
  'start',
  'end',
  'reason',
  'notes',
  'cancellationReason',
] as const satisfies readonly (keyof AppointmentRecord)[];

// Statuses that say the visit is still to come.
const UPCOMING_STATUSES: readonly AppointmentStatus[] = [
  AppointmentStatus.Scheduled,
  AppointmentStatus.Confirmed,
  AppointmentStatus.Cancelled,
];

// Statuses that say how a visit went, so it must have begun.
const OUTCOME_STATUSES: readonly AppointmentStatus[] = [
  AppointmentStatus.Completed,
  AppointmentStatus.NoShow,
];

/** True when the slot starts at `now` or earlier. */
export function checkIsStarted({
  slot,
  now,
}: {
  slot: AppointmentSlot;
  now: ClinicMoment;
}): boolean {
  const nowAsSlot = { date: now.date, start: now.minutes };
  const startAsMoment = { date: slot.date, minutes: slot.start };
  const isNowBeforeStart = checkIsStartingBefore({
    at: nowAsSlot,
    now: startAsMoment,
  });

  return !isNowBeforeStart;
}

/**
 * True when the status fits the moment it is set: a patient arrives on the
 * visit's day, a visit is completed or missed once it has begun, and one that
 * has begun can no longer be scheduled, confirmed or cancelled (it is a
 * no-show instead). Apply it only when the status changes.
 */
export function checkIsStatusTimely({
  status,
  slot,
  now,
}: {
  status: AppointmentStatus;
  slot: AppointmentSlot;
  now: ClinicMoment;
}): boolean {
  const isStarted = checkIsStarted({ slot, now });

  const isArrival = status === AppointmentStatus.Arrived;
  if (isArrival) return slot.date === now.date;

  const isOutcome = OUTCOME_STATUSES.includes(status);
  if (isOutcome) return isStarted;

  const isUpcoming = UPCOMING_STATUSES.includes(status);
  if (isUpcoming) return !isStarted;

  return true;
}

/** True unless the appointment is cancelled without saying why. */
export function checkIsCancellationReasonValid({
  status,
  cancellationReason,
}: Pick<AppointmentRecord, 'status' | 'cancellationReason'>): boolean {
  const isCancelled = status === AppointmentStatus.Cancelled;
  if (!isCancelled) return true;

  const reason = cancellationReason?.trim() ?? '';

  return reason.length > 0;
}

// Fields a cancelled appointment may still change; the status only to restore it.
const CANCELLED_EDITABLE_FIELDS: readonly (keyof AppointmentRecord)[] = [
  'status',
  'notes',
  'cancellationReason',
];

/** The fields an appointment in this status may no longer change. */
export function lockedFieldsOf(
  status: AppointmentStatus,
): readonly (keyof AppointmentRecord)[] {
  const isCancelled = status === AppointmentStatus.Cancelled;
  if (isCancelled) {
    return RECORD_FIELDS.filter(
      (field) => !CANCELLED_EDITABLE_FIELDS.includes(field),
    );
  }

  // Completed and no-show visits keep where, when and with whom they happened.
  const isPlacementLocked = checkIsPlacementLocked(status);
  if (isPlacementLocked)
    return ['date', 'start', 'end', 'employeeId', 'patientId'];

  return [];
}

/** True when `updated` changes none of the fields `current` has locked. */
export function checkIsDetailsEditable({
  current,
  updated,
}: {
  current: AppointmentRecord;
  updated: AppointmentRecord;
}): boolean {
  const lockedFields = lockedFieldsOf(current.status);

  return lockedFields.every((field) => current[field] === updated[field]);
}

/** The last date that may be booked on `today` (`YYYY-MM-DD`). */
export function lastBookableDate(today: string): string {
  return dayjs(today).add(BOOKING_HORIZON_MONTHS, 'month').format('YYYY-MM-DD');
}

/** True when `date` is no more than BOOKING_HORIZON_MONTHS after `now`. */
export function checkIsWithinBookingHorizon({
  date,
  now,
}: {
  date: string;
  now: ClinicMoment;
}): boolean {
  const lastDate = lastBookableDate(now.date);

  // `YYYY-MM-DD` strings compare in calendar order.
  return date <= lastDate;
}
