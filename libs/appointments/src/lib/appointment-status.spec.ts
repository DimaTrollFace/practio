import {
  APPOINTMENT_STATUSES,
  AppointmentStatus,
  blocksTime,
  isAppointmentStatus,
  isPlacementLocked,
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

describe('blocksTime', () => {
  it.each([
    AppointmentStatus.Scheduled,
    AppointmentStatus.Confirmed,
    AppointmentStatus.Arrived,
    AppointmentStatus.Completed,
  ])('holds the time when %s', (status) => {
    expect(blocksTime(status)).toBe(true);
  });

  it.each([AppointmentStatus.Cancelled, AppointmentStatus.NoShow])(
    'frees the time when %s',
    (status) => {
      expect(blocksTime(status)).toBe(false);
    },
  );
});

describe('isPlacementLocked', () => {
  it.each([
    AppointmentStatus.Scheduled,
    AppointmentStatus.Confirmed,
    AppointmentStatus.Arrived,
  ])('lets %s move', (status) => {
    expect(isPlacementLocked(status)).toBe(false);
  });

  it.each([
    AppointmentStatus.Completed,
    AppointmentStatus.Cancelled,
    AppointmentStatus.NoShow,
  ])('keeps %s in place', (status) => {
    expect(isPlacementLocked(status)).toBe(true);
  });
});
