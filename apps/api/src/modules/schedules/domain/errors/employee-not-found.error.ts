import { ScheduleErrorCode } from './schedule-error-code';

export class EmployeeNotFoundError extends Error {
  readonly code: ScheduleErrorCode = 'EMPLOYEE_NOT_FOUND';

  constructor() {
    super('The employee was not found.');
    this.name = 'EmployeeNotFoundError';
  }
}
