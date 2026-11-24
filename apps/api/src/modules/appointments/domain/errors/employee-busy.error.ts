import { AppointmentErrorCode } from './appointment-error-code';

export class EmployeeBusyError extends Error {
  readonly code: AppointmentErrorCode = 'EMPLOYEE_BUSY';

  constructor() {
    super('The employee has another appointment at this time.');
    this.name = 'EmployeeBusyError';
  }
}
