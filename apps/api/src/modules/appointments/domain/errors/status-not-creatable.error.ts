import { AppointmentErrorCode } from './appointment-error-code';

export class StatusNotCreatableError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.StatusNotCreatable;

  constructor() {
    super('A new appointment must be scheduled or confirmed.');
    this.name = 'StatusNotCreatableError';
  }
}
