import { AppointmentErrorCode } from './appointment-error-code';

export class InvalidDateRangeError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.InvalidDateRange;

  constructor(maxDays: number) {
    super(
      `The period must start on or before its end and span at most ${maxDays} days.`,
    );
    this.name = 'InvalidDateRangeError';
  }
}
