import { AppointmentErrorCode } from './appointment-error-code';

export class OffTimeGridError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.OffTimeGrid;

  constructor() {
    super('The appointment must start and end on a 5-minute mark.');
    this.name = 'OffTimeGridError';
  }
}
