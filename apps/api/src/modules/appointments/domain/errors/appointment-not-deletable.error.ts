import { AppointmentErrorCode } from './appointment-error-code';

export class AppointmentNotDeletableError extends Error {
  readonly code: AppointmentErrorCode =
    AppointmentErrorCode.AppointmentNotDeletable;

  constructor() {
    super('Only a scheduled or confirmed appointment can be deleted.');
    this.name = 'AppointmentNotDeletableError';
  }
}
