import {
  APPOINTMENT_STATUSES,
  AppointmentStatus,
  checkIsBlockingTime,
  checkIsDeletable,
  isAppointmentStatus,
  checkIsPlacementLocked,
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

describe('checkIsBlockingTime', () => {
  it.each([
    AppointmentStatus.Scheduled,
    AppointmentStatus.Confirmed,
    AppointmentStatus.Arrived,
    AppointmentStatus.Completed,
  ])('holds the time when %s', (status) => {
    expect(checkIsBlockingTime(status)).toBe(true);
  });

  it.each([AppointmentStatus.Cancelled, AppointmentStatus.NoShow])(
    'frees the time when %s',
    (status) => {
      expect(checkIsBlockingTime(status)).toBe(false);
    },
  );
});

describe('checkIsPlacementLocked', () => {
  it.each([
    AppointmentStatus.Scheduled,
    AppointmentStatus.Confirmed,
    AppointmentStatus.Arrived,
  ])('lets %s move', (status) => {
    expect(checkIsPlacementLocked(status)).toBe(false);
  });

  it.each([
    AppointmentStatus.Completed,
    AppointmentStatus.Cancelled,
    AppointmentStatus.NoShow,
  ])('keeps %s in place', (status) => {
    expect(checkIsPlacementLocked(status)).toBe(true);
  });
});

describe('checkIsDeletable', () => {
  it.each([AppointmentStatus.Scheduled, AppointmentStatus.Confirmed])(
    'deletes %s',
    (status) => {
      expect(checkIsDeletable(status)).toBe(true);
    },
  );

  it.each([
    AppointmentStatus.Arrived,
    AppointmentStatus.Completed,
    AppointmentStatus.Cancelled,
    AppointmentStatus.NoShow,
  ])('keeps %s as history', (status) => {
    expect(checkIsDeletable(status)).toBe(false);
  });
});
