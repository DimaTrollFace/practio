import { AppointmentErrorCode } from './appointment-error-code';

export class OutsideWorkingHoursError extends Error {
  readonly code: AppointmentErrorCode =
    AppointmentErrorCode.OutsideWorkingHours;

  constructor() {
    super("The appointment is outside the employee's working hours.");
    this.name = 'OutsideWorkingHoursError';
  }
}
