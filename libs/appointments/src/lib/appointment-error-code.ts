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
}

export const APPOINTMENT_ERROR_CODES: readonly AppointmentErrorCode[] =
  Object.values(AppointmentErrorCode);

export function isAppointmentErrorCode(
  value: unknown,
): value is AppointmentErrorCode {
  return APPOINTMENT_ERROR_CODES.includes(value as AppointmentErrorCode);
}
