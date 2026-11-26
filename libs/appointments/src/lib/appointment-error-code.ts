// Stable codes the API sends with an appointment error and clients switch
// on. Messages are for people and may change.
export enum AppointmentErrorCode {
  InvalidTimeRange = 'INVALID_TIME_RANGE',
  InvalidDateRange = 'INVALID_DATE_RANGE',
  AppointmentNotFound = 'APPOINTMENT_NOT_FOUND',
  PatientNotFound = 'PATIENT_NOT_FOUND',
  EmployeeNotFound = 'EMPLOYEE_NOT_FOUND',
  EmployeeBusy = 'EMPLOYEE_BUSY',
  PatientBusy = 'PATIENT_BUSY',
  OutsideWorkingHours = 'OUTSIDE_WORKING_HOURS',
  AppointmentInPast = 'APPOINTMENT_IN_PAST',
  AppointmentLocked = 'APPOINTMENT_LOCKED',
  StatusTransitionNotAllowed = 'STATUS_TRANSITION_NOT_ALLOWED',
  StatusNotAllowedNow = 'STATUS_NOT_ALLOWED_NOW',
  StatusNotCreatable = 'STATUS_NOT_CREATABLE',
  CancellationReasonRequired = 'CANCELLATION_REASON_REQUIRED',
  AppointmentNotDeletable = 'APPOINTMENT_NOT_DELETABLE',
  InvalidDuration = 'INVALID_DURATION',
  OffTimeGrid = 'OFF_TIME_GRID',
  TooFarAhead = 'TOO_FAR_AHEAD',
}

export const APPOINTMENT_ERROR_CODES: readonly AppointmentErrorCode[] =
  Object.values(AppointmentErrorCode);

export function isAppointmentErrorCode(
  value: unknown,
): value is AppointmentErrorCode {
  return APPOINTMENT_ERROR_CODES.includes(value as AppointmentErrorCode);
}
