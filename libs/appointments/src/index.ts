export {
  APPOINTMENT_ERROR_CODES,
  AppointmentErrorCode,
  isAppointmentErrorCode,
} from './lib/appointment-error-code.js';
export {
  APPOINTMENT_STATUSES,
  AppointmentStatus,
  BLOCKING_STATUSES,
  checkIsBlockingTime,
  checkIsDeletable,
  DELETABLE_STATUSES,
  FREEING_STATUSES,
  isAppointmentStatus,
  checkIsPlacementLocked,
  LOCKED_STATUSES,
} from './lib/appointment-status.js';
export {
  BOOKING_HORIZON_MONTHS,
  checkIsDurationAllowed,
  checkIsOnTimeGrid,
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  type MinuteRange,
  TIME_GRID_MINUTES,
} from './lib/appointment-limits.js';
export {
  ALLOWED_TRANSITIONS,
  checkIsCreatableStatus,
  checkIsTransitionAllowed,
  CREATABLE_STATUSES,
  type StatusTransition,
} from './lib/appointment-transitions.js';
export {
  type AppointmentRecord,
  type AppointmentSlot,
  checkIsCancellationReasonValid,
  checkIsDetailsEditable,
  checkIsStarted,
  checkIsStatusTimely,
  checkIsWithinBookingHorizon,
  lastBookableDate,
  lockedFieldsOf,
} from './lib/appointment-rules.js';
