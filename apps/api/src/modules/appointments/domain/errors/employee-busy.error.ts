import { AppointmentErrorCode } from './appointment-error-code';

export class EmployeeBusyError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.EmployeeBusy;

  constructor() {
    super('The employee has another appointment at this time.');
    this.name = 'EmployeeBusyError';
  }
}
