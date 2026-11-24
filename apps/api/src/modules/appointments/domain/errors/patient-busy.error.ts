import { AppointmentErrorCode } from './appointment-error-code';

export class PatientBusyError extends Error {
  readonly code: AppointmentErrorCode = AppointmentErrorCode.PatientBusy;

  constructor() {
    super('The patient has another appointment at this time.');
    this.name = 'PatientBusyError';
  }
}
