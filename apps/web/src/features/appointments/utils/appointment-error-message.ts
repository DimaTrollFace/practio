import {
  AppointmentErrorCode,
  isAppointmentErrorCode,
} from '@practio/appointments';
import { hasKey } from '@/shared/utils/has-key';

const SAVE_FAILED = 'appointment-save-failed';
const DELETE_FAILED = 'appointment-delete-failed';

// The booking conflicts and rules a person can act on. Any other failure gets
// the general message.
const MESSAGE_KEY_BY_CODE: Partial<Record<AppointmentErrorCode, string>> = {
  [AppointmentErrorCode.EmployeeBusy]: 'appointment-employee-busy',
  [AppointmentErrorCode.PatientBusy]: 'appointment-patient-busy',
  [AppointmentErrorCode.OutsideWorkingHours]:
    'appointment-outside-working-hours',
  [AppointmentErrorCode.AppointmentInPast]: 'appointment-in-past',
  [AppointmentErrorCode.AppointmentLocked]: 'appointment-locked',
  [AppointmentErrorCode.StatusTransitionNotAllowed]:
    'appointment-status-transition-not-allowed',
  [AppointmentErrorCode.StatusNotAllowedNow]:
    'appointment-status-not-allowed-now',
  [AppointmentErrorCode.StatusNotCreatable]: 'appointment-status-not-creatable',
  [AppointmentErrorCode.CancellationReasonRequired]:
    'appointment-cancellation-reason-required',
  [AppointmentErrorCode.AppointmentNotDeletable]: 'appointment-not-deletable',
  [AppointmentErrorCode.InvalidDuration]: 'appointment-invalid-duration',
  [AppointmentErrorCode.OffTimeGrid]: 'appointment-off-time-grid',
  [AppointmentErrorCode.TooFarAhead]: 'appointment-too-far-ahead',
};

function errorCode(error: unknown): AppointmentErrorCode | undefined {
  if (!hasKey(error, 'data')) return undefined;

  const { data } = error;
  if (!hasKey(data, 'code')) return undefined;

  if (!isAppointmentErrorCode(data.code)) return undefined;

  return data.code;
}

function messageKey(error: unknown): string | undefined {
  const code = errorCode(error);
  if (code === undefined) return undefined;

  return MESSAGE_KEY_BY_CODE[code];
}

/**
 * The translation key of the message for a failed create or update: the
 * conflict the API reported, or the general "could not save".
 */
export function appointmentSaveErrorKey(error: unknown): string {
  const key = messageKey(error);

  return key ?? SAVE_FAILED;
}

/**
 * The translation key of the message for a failed delete: the rule the API
 * reported, or the general "could not delete".
 */
export function appointmentDeleteErrorKey(error: unknown): string {
  const key = messageKey(error);

  return key ?? DELETE_FAILED;
}
