import { AppointmentErrorCode } from './appointment-error-code';

export class CancellationReasonRequiredError extends Error {
  readonly code: AppointmentErrorCode =
    AppointmentErrorCode.CancellationReasonRequired;

  constructor() {
    super('A cancelled appointment needs a cancellation reason.');
    this.name = 'CancellationReasonRequiredError';
  }
}
