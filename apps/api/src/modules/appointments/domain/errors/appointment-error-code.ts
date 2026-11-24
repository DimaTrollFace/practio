// Stable codes clients switch on. Messages are for people and may change.
export const APPOINTMENT_ERROR_CODES = [
  'INVALID_TIME_RANGE',
  'INVALID_DATE_RANGE',
  'APPOINTMENT_NOT_FOUND',
  'PATIENT_NOT_FOUND',
  'EMPLOYEE_NOT_FOUND',
  'EMPLOYEE_BUSY',
  'PATIENT_BUSY',
  'OUTSIDE_WORKING_HOURS',
] as const;

export type AppointmentErrorCode = (typeof APPOINTMENT_ERROR_CODES)[number];
