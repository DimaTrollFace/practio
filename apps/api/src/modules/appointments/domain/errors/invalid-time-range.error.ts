import { AppointmentErrorCode } from './appointment-error-code';

export class InvalidTimeRangeError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.InvalidTimeRange;

  constructor() {
    super('The start time must be before the end time.');
    this.name = 'InvalidTimeRangeError';
  }
}
