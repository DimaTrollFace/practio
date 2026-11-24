import { AppointmentErrorCode } from './appointment-error-code';

export class PatientBusyError extends Error {
  readonly code: AppointmentErrorCode = 'PATIENT_BUSY';

  constructor() {
    super('The patient has another appointment at this time.');
    this.name = 'PatientBusyError';
  }
}
