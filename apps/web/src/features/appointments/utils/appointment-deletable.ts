import { checkIsDeletable } from '@practio/appointments';
import { toKnownAppointmentStatus } from '@/entities/appointment';
import type { Appointment } from '../types/appointment';

/**
 * True when the appointment may be deleted: only a scheduled or confirmed
 * booking; the rest are history. The API refuses the same deletes.
 */
export function checkIsAppointmentDeletable(
  appointment: Appointment | undefined,
): boolean {
  if (!appointment) return false;

  const status = toKnownAppointmentStatus(appointment.status);

  return checkIsDeletable(status);
}
