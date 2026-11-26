import { type AppointmentRecord, lockedFieldsOf } from '@practio/appointments';
import { toKnownAppointmentStatus } from '@/entities/appointment';
import type { Appointment } from '../types/appointment';
import type { AppointmentInput } from './appointment-input';

// The form field that holds each record field.
const FORM_FIELD_BY_RECORD_FIELD: Record<
  keyof AppointmentRecord,
  keyof AppointmentInput
> = {
  status: 'status',
  patientId: 'patientId',
  employeeId: 'employeeId',
  date: 'date',
  start: 'startTime',
  end: 'endTime',
  reason: 'reason',
  notes: 'notes',
  cancellationReason: 'cancellationReason',
};

/**
 * The form fields the saved appointment's status no longer lets change; none
 * while creating one. The API refuses the same changes.
 */
export function lockedFormFieldsOf(
  appointment: Appointment | undefined,
): ReadonlySet<keyof AppointmentInput> {
  if (!appointment) return new Set();

  const status = toKnownAppointmentStatus(appointment.status);
  const recordFields = lockedFieldsOf(status);
  const formFields = recordFields.map(
    (field) => FORM_FIELD_BY_RECORD_FIELD[field],
  );

  return new Set(formFields);
}
