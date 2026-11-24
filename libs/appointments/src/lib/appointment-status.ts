// Where an appointment is in its life. No transition rules yet: any status may
// follow any other.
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
