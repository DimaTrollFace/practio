import {
  type AppointmentStatus,
  checkIsCreatableStatus,
  checkIsStatusTimely,
  checkIsTransitionAllowed,
} from '@practio/appointments';
import { type ClinicMoment, parseTime } from '@practio/dates';
import { toKnownAppointmentStatus } from '@/entities/appointment';
import type { Appointment } from '../types/appointment';

export interface CheckIsStatusOfferedInput {
  /** The saved appointment; undefined while creating one. */
  appointment: Appointment | undefined;
  status: AppointmentStatus;
  now: ClinicMoment;
}

/**
 * True when the form may offer `status`: a new appointment starts scheduled
 * or confirmed; a saved one keeps its status or moves on as the lifecycle and
 * the clock allow. The API checks the same rules.
 */
export function checkIsStatusOffered({
  appointment,
  status,
  now,
}: CheckIsStatusOfferedInput): boolean {
  if (!appointment) return checkIsCreatableStatus(status);

  const currentStatus = toKnownAppointmentStatus(appointment.status);
  const isCurrent = status === currentStatus;
  if (isCurrent) return true;

  const isAllowed = checkIsTransitionAllowed({
    from: currentStatus,
    to: status,
  });
  if (!isAllowed) return false;

  const slot = {
    date: appointment.date,
    start: parseTime(appointment.startTime),
    end: parseTime(appointment.endTime),
  };

  return checkIsStatusTimely({ status, slot, now });
}
