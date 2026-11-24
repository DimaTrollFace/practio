import { AppointmentErrorCode } from './appointment-error-code';

export class AppointmentInPastError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.AppointmentInPast;

  constructor() {
    super('The appointment starts in the past.');
    this.name = 'AppointmentInPastError';
  }
}
