import { AppointmentErrorCode } from './appointment-error-code';

export class TooFarAheadError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.TooFarAhead;

  constructor() {
    super('The appointment is booked too far ahead.');
    this.name = 'TooFarAheadError';
  }
}
