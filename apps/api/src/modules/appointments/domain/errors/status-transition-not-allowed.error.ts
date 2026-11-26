import { AppointmentErrorCode } from './appointment-error-code';

export class StatusTransitionNotAllowedError extends Error {
  readonly code: AppointmentErrorCode =
    AppointmentErrorCode.StatusTransitionNotAllowed;

  constructor() {
    super('The appointment cannot change to this status.');
    this.name = 'StatusTransitionNotAllowedError';
  }
}
