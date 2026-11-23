import { AppointmentStatus } from '@practio/appointments';
import { Appointment } from './appointment';

// One place to update when Appointment gains a field.
export function buildAppointment(
  overrides: Partial<Appointment> = {},
): Appointment {
  return {
    id: 'appointment-1',
    patientId: 'patient-1',
    employeeId: 'employee-1',
    date: '2026-11-23',
    start: 10 * 60,
    end: 10 * 60 + 30,
    status: AppointmentStatus.Scheduled,
    reason: null,
    notes: null,
    cancellationReason: null,
    ...overrides,
  };
}
