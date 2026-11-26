import { AppointmentErrorCode } from './appointment-error-code';

export class StatusNotAllowedNowError extends Error {
  readonly code: AppointmentErrorCode =
    AppointmentErrorCode.StatusNotAllowedNow;

  constructor() {
    super('The appointment cannot take this status at this time.');
    this.name = 'StatusNotAllowedNowError';
  }
}
