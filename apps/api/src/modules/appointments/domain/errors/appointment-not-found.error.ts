import { AppointmentErrorCode } from './appointment-error-code';

export class AppointmentNotFoundError extends Error {
  readonly code: AppointmentErrorCode =
    AppointmentErrorCode.AppointmentNotFound;

  constructor() {
    super('The appointment was not found.');
    this.name = 'AppointmentNotFoundError';
  }
}
