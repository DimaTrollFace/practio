import {
  APPOINTMENT_STATUSES,
  AppointmentStatus,
  isAppointmentStatus,
} from './appointment-status.js';

describe('isAppointmentStatus', () => {
  it.each(APPOINTMENT_STATUSES)('accepts %s', (status) => {
    expect(isAppointmentStatus(status)).toBe(true);
  });

  it.each(['NoShow', 'Cancelled', '', null, undefined, 1])(
    'rejects %s',
    (value) => {
      expect(isAppointmentStatus(value)).toBe(false);
    },
  );

  it('lists the wire values', () => {
    expect(AppointmentStatus.NoShow).toBe('no-show');
  });
});
