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
