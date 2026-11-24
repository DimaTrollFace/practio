import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { AppointmentInPastError } from '../errors/appointment-in-past.error';
import { AppointmentLockedError } from '../errors/appointment-locked.error';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { buildAppointment } from './appointment.fixture';
import {
  checkIsAppointmentOverlapping,
  assertMovable,
  assertNotInPast,
  assertValidAppointmentTimes,
  checkIsMove,
  checkIsWithinWorkingHours,
} from './appointment';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;
const DATE = '2026-11-23';

describe('assertValidAppointmentTimes', () => {
  it('accepts a start before the end', () => {
    expect(() =>
      assertValidAppointmentTimes({ date: DATE, start: at(9), end: at(9, 1) }),
    ).not.toThrow();
  });

  it.each([
    ['an equal start and end', at(9), at(9)],
    ['a start after the end', at(18), at(9)],
  ])('rejects %s', (_label, start, end) => {
    expect(() =>
      assertValidAppointmentTimes({ date: DATE, start, end }),
    ).toThrow(InvalidTimeRangeError);
  });
});

describe('checkIsAppointmentOverlapping', () => {
  const ten = { date: DATE, start: at(10), end: at(11) };

  it('is true when the times share a minute on the same date', () => {
    expect(
      checkIsAppointmentOverlapping(ten, {
        date: DATE,
        start: at(10, 59),
        end: at(12),
      }),
    ).toBe(true);
  });

  it('is false for times that only touch', () => {
    expect(
      checkIsAppointmentOverlapping(ten, {
        date: DATE,
        start: at(11),
        end: at(12),
      }),
    ).toBe(false);
  });

  it('is false on another date', () => {
    expect(
      checkIsAppointmentOverlapping(ten, { ...ten, date: '2026-11-24' }),
    ).toBe(false);
  });
});

describe('checkIsWithinWorkingHours', () => {
  const times = (start: number, end: number) => ({ date: DATE, start, end });
  const day = [
    { start: at(13), end: at(18) },
    { start: at(9), end: at(13) },
    { start: at(19), end: at(20) },
  ];

  it.each([
    ['exactly an interval', times(at(9), at(13))],
    ['inside an interval', times(at(10), at(11))],
    ['across intervals that touch', times(at(12), at(14))],
  ])('accepts times %s', (_label, value) => {
    expect(checkIsWithinWorkingHours(value, day)).toBe(true);
  });

  it.each([
    ['starting before work', times(at(8, 30), at(9, 30))],
    ['ending after work', times(at(17, 30), at(18, 30))],
    ['across a break', times(at(17), at(19, 30))],
    ['within a break', times(at(18), at(19))],
  ])('rejects times %s', (_label, value) => {
    expect(checkIsWithinWorkingHours(value, day)).toBe(false);
  });

  it('rejects any time on a day off', () => {
    expect(checkIsWithinWorkingHours(times(at(10), at(11)), [])).toBe(false);
  });
});

describe('checkIsMove', () => {
  const current = buildAppointment();

  it.each([
    ['date', { date: '2026-11-24' }],
    ['start', { start: at(9) }],
    ['end', { end: at(12) }],
    ['employee', { employeeId: 'employee-2' }],
  ])('is true when the %s changes', (_label, change) => {
    expect(checkIsMove(current, { ...current, ...change })).toBe(true);
  });

  it('is false when only the status, patient or details change', () => {
    expect(
      checkIsMove(current, {
        ...current,
        status: AppointmentStatus.Completed,
        patientId: 'patient-2',
        notes: 'Bring scans',
      }),
    ).toBe(false);
  });
});

describe('assertNotInPast', () => {
  const now = { date: DATE, minutes: at(10) };

  it('accepts a start at now or later', () => {
    expect(() =>
      assertNotInPast({ date: DATE, start: at(10), end: at(11) }, now),
    ).not.toThrow();
    expect(() =>
      assertNotInPast({ date: '2026-11-24', start: at(8), end: at(9) }, now),
    ).not.toThrow();
  });

  it('rejects a start before now', () => {
    expect(() =>
      assertNotInPast({ date: DATE, start: at(9, 59), end: at(11) }, now),
    ).toThrow(AppointmentInPastError);
    expect(() =>
      assertNotInPast({ date: '2026-11-22', start: at(18), end: at(19) }, now),
    ).toThrow(AppointmentInPastError);
  });
});

describe('assertMovable', () => {
  it.each([
    AppointmentStatus.Scheduled,
    AppointmentStatus.Confirmed,
    AppointmentStatus.Arrived,
  ])('lets a %s appointment move', (status) => {
    expect(() => assertMovable(buildAppointment({ status }))).not.toThrow();
  });

  it.each([
    AppointmentStatus.Completed,
    AppointmentStatus.Cancelled,
    AppointmentStatus.NoShow,
  ])('keeps a %s appointment in place', (status) => {
    expect(() => assertMovable(buildAppointment({ status }))).toThrow(
      AppointmentLockedError,
    );
  });
});
