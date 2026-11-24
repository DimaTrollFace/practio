import {
  AppointmentErrorCode,
  isAppointmentErrorCode,
} from '@practio/appointments';
import { hasKey } from '@/shared/utils/has-key';

const SAVE_FAILED = 'appointment-save-failed';

// The booking conflicts a person can act on. Any other failure gets the
// general message.
const MESSAGE_KEY_BY_CODE: Partial<Record<AppointmentErrorCode, string>> = {
  [AppointmentErrorCode.EmployeeBusy]: 'appointment-employee-busy',
  [AppointmentErrorCode.PatientBusy]: 'appointment-patient-busy',
  [AppointmentErrorCode.OutsideWorkingHours]:
    'appointment-outside-working-hours',
  [AppointmentErrorCode.AppointmentInPast]: 'appointment-in-past',
  [AppointmentErrorCode.AppointmentLocked]: 'appointment-locked',
};

function errorCode(error: unknown): AppointmentErrorCode | undefined {
  if (!hasKey(error, 'data')) return undefined;

  const { data } = error;
  if (!hasKey(data, 'code')) return undefined;

  if (!isAppointmentErrorCode(data.code)) return undefined;

  return data.code;
}

/**
 * The translation key of the message for a failed create or update: the
 * conflict the API reported, or the general "could not save".
 */
export function appointmentSaveErrorKey(error: unknown): string {
  const code = errorCode(error);
  const key = code === undefined ? undefined : MESSAGE_KEY_BY_CODE[code];

  return key ?? SAVE_FAILED;
}
