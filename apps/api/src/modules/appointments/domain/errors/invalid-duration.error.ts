import { AppointmentErrorCode } from './appointment-error-code';

export class InvalidDurationError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.InvalidDuration;

  constructor() {
    super('The appointment must last from 5 minutes to 8 hours.');
    this.name = 'InvalidDurationError';
  }
}
