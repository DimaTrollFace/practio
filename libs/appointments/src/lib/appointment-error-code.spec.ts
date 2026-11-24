import {
  APPOINTMENT_ERROR_CODES,
  AppointmentErrorCode,
  isAppointmentErrorCode,
} from './appointment-error-code.js';

describe('isAppointmentErrorCode', () => {
  it.each(APPOINTMENT_ERROR_CODES)('accepts %s', (code) => {
    expect(isAppointmentErrorCode(code)).toBe(true);
  });

  it.each(['EmployeeBusy', 'SOMETHING_NEW', '', null, undefined, 409])(
    'rejects %s',
    (value) => {
      expect(isAppointmentErrorCode(value)).toBe(false);
    },
  );

  it('lists the wire values', () => {
    expect(AppointmentErrorCode.OutsideWorkingHours).toBe(
      'OUTSIDE_WORKING_HOURS',
    );
  });
});
