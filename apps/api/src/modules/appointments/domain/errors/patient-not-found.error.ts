import { AppointmentErrorCode } from './appointment-error-code';

export class PatientNotFoundError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.PatientNotFound;

  constructor() {
    super('The patient was not found.');
    this.name = 'PatientNotFoundError';
  }
}
