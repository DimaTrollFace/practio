// Stable codes clients switch on. Messages are for people and may change.
export const SCHEDULE_ERROR_CODES = [
  'INVALID_TIME_RANGE',
  'INVALID_DATE_RANGE',
  'OVERLAPPING_WORKING_SLOT',
  'WORKING_SLOT_NOT_FOUND',
  'WORKING_SLOT_OVERRIDE_NOT_FOUND',
  'EMPLOYEE_NOT_FOUND',
] as const;

export type ScheduleErrorCode = (typeof SCHEDULE_ERROR_CODES)[number];
