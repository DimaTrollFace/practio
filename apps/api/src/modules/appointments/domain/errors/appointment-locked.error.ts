import { AppointmentErrorCode } from './appointment-error-code';

export class AppointmentLockedError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.AppointmentLocked;

  constructor() {
    super('A completed, cancelled or no-show appointment cannot be moved.');
    this.name = 'AppointmentLockedError';
  }
}
