// Where an appointment is in its life. Which status may follow which is in
// appointment-transitions.ts.
export enum AppointmentStatus {
  Scheduled = 'scheduled',
  Confirmed = 'confirmed',
  Arrived = 'arrived',
  Completed = 'completed',
  Cancelled = 'cancelled',
  NoShow = 'no-show',
}

export const APPOINTMENT_STATUSES: readonly AppointmentStatus[] =
  Object.values(AppointmentStatus);

export function isAppointmentStatus(
  value: unknown,
): value is AppointmentStatus {
  return APPOINTMENT_STATUSES.includes(value as AppointmentStatus);
}

/** Statuses that free the time: the visit will not happen, or did not. */
export const FREEING_STATUSES: readonly AppointmentStatus[] = [
  AppointmentStatus.Cancelled,
  AppointmentStatus.NoShow,
];

/** Statuses that hold their time, so other bookings may not overlap them. */
export const BLOCKING_STATUSES: readonly AppointmentStatus[] =
  APPOINTMENT_STATUSES.filter((status) => !FREEING_STATUSES.includes(status));

export function checkIsBlockingTime(status: AppointmentStatus): boolean {
  return BLOCKING_STATUSES.includes(status);
}

/** Statuses after which an appointment stays where it is. */
export const LOCKED_STATUSES: readonly AppointmentStatus[] = [
  ...FREEING_STATUSES,
  AppointmentStatus.Completed,
];

/** True when an appointment in this status may not change its date, time or employee. */
export function checkIsPlacementLocked(status: AppointmentStatus): boolean {
  return LOCKED_STATUSES.includes(status);
}

/** Statuses of bookings that may still be deleted, as made by mistake. */
export const DELETABLE_STATUSES: readonly AppointmentStatus[] = [
  AppointmentStatus.Scheduled,
  AppointmentStatus.Confirmed,
];

/** True when an appointment in this status may be deleted; the others are history. */
export function checkIsDeletable(status: AppointmentStatus): boolean {
  return DELETABLE_STATUSES.includes(status);
}
