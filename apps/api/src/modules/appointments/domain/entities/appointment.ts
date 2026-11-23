import { AppointmentStatus } from '@practio/appointments';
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
