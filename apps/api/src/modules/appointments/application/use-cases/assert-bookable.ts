import {
  AppointmentDetails,
  checkIsAppointmentOverlapping,
  checkIsBlockingTime,
  checkIsWithinWorkingHours,
} from '../../domain/entities/appointment';
import { EmployeeBusyError } from '../../domain/errors/employee-busy.error';
import { OutsideWorkingHoursError } from '../../domain/errors/outside-working-hours.error';
import { PatientBusyError } from '../../domain/errors/patient-busy.error';
import { AppointmentRepository } from '../ports/out/appointment.repository';
import { WorkingHoursLookup } from '../ports/out/working-hours-lookup';

export interface BookingContext {
  appointments: AppointmentRepository;
  workingHours: WorkingHoursLookup;
  /** The appointment being changed, which does not clash with itself. */
  excludeId?: string;
}

// An appointment that holds its time must fall within the employee's working
// hours and overlap no other such appointment of the employee or the patient.
// Run it under the booking lock, or a concurrent booking can slip past.
export async function assertBookable(
  details: AppointmentDetails,
  { appointments, workingHours, excludeId }: BookingContext,
): Promise<void> {
  if (!checkIsBlockingTime(details.status)) return;

  const intervals = await workingHours.intervalsOn({
    employeeId: details.employeeId,
    date: details.date,
  });
  if (!checkIsWithinWorkingHours(details, intervals)) {
    throw new OutsideWorkingHoursError();
  }

  const others = await appointments.listBlockingOn({
    date: details.date,
    employeeId: details.employeeId,
    patientId: details.patientId,
    excludeId,
  });
  const clashes = others.filter((other) =>
    checkIsAppointmentOverlapping(other, details),
  );
  if (clashes.some((other) => other.employeeId === details.employeeId)) {
    throw new EmployeeBusyError();
  }
  if (clashes.some((other) => other.patientId === details.patientId)) {
    throw new PatientBusyError();
  }
}
