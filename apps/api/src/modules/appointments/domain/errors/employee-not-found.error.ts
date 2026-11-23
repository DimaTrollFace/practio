import { AppointmentErrorCode } from './appointment-error-code';

export class EmployeeNotFoundError extends Error {
  readonly code: AppointmentErrorCode = 'EMPLOYEE_NOT_FOUND';

  constructor() {
    super('The employee was not found.');
    this.name = 'EmployeeNotFoundError';
  }
}
