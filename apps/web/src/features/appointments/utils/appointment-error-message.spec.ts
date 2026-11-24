import { AppointmentErrorCode } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { appointmentSaveErrorKey } from './appointment-error-message';

const apiError = (code: unknown) => ({
  code: 409,
  data: { statusCode: 409, code, message: 'Whatever the API says.' },
});

describe('appointmentSaveErrorKey', () => {
  it.each([
    [AppointmentErrorCode.EmployeeBusy, 'appointment-employee-busy'],
    [AppointmentErrorCode.PatientBusy, 'appointment-patient-busy'],
    [
      AppointmentErrorCode.OutsideWorkingHours,
      'appointment-outside-working-hours',
    ],
    [AppointmentErrorCode.AppointmentInPast, 'appointment-in-past'],
    [AppointmentErrorCode.AppointmentLocked, 'appointment-locked'],
  ])('explains %s', (code, key) => {
    expect(appointmentSaveErrorKey(apiError(code))).toBe(key);
  });

  it('falls back to the general message for any other failure', () => {
    const others = [
      apiError(AppointmentErrorCode.AppointmentNotFound),
      apiError('SOMETHING_NEW'),
      apiError(undefined),
      { code: 0, data: { message: 'Failed to fetch' } },
      { message: 'Rejected' },
      null,
      undefined,
    ];

    for (const error of others) {
      expect(appointmentSaveErrorKey(error)).toBe('appointment-save-failed');
    }
  });
});
