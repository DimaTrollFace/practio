import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { AppointmentInPastError } from '../errors/appointment-in-past.error';
import { AppointmentLockedError } from '../errors/appointment-locked.error';
import { AppointmentNotDeletableError } from '../errors/appointment-not-deletable.error';
import { CancellationReasonRequiredError } from '../errors/cancellation-reason-required.error';
import { InvalidDurationError } from '../errors/invalid-duration.error';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { OffTimeGridError } from '../errors/off-time-grid.error';
import { StatusNotAllowedNowError } from '../errors/status-not-allowed-now.error';
import { StatusNotCreatableError } from '../errors/status-not-creatable.error';
import { StatusTransitionNotAllowedError } from '../errors/status-transition-not-allowed.error';
import { TooFarAheadError } from '../errors/too-far-ahead.error';
import { buildAppointment } from './appointment.fixture';
import {
  assertCancellationReason,
  assertCreatableStatus,
  assertDeletable,
  assertDetailsEditable,
  assertStatusTimely,
  assertTransitionAllowed,
  assertWithinLimits,
  checkIsAppointmentOverlapping,
  clearStaleCancellationReason,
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

const { Scheduled, Arrived, Completed, Cancelled } = AppointmentStatus;

// The rules themselves are tested in @practio/appointments; these check that
// each one throws its error.
describe('assertTransitionAllowed', () => {
  it('lets an arrived appointment complete', () => {
    expect(() =>
      assertTransitionAllowed({ from: Arrived, to: Completed }),
    ).not.toThrow();
  });

  it('refuses to complete a scheduled appointment', () => {
    expect(() =>
      assertTransitionAllowed({ from: Scheduled, to: Completed }),
    ).toThrow(StatusTransitionNotAllowedError);
  });
});

describe('assertCreatableStatus', () => {
  it('creates a scheduled appointment', () => {
    expect(() => assertCreatableStatus(Scheduled)).not.toThrow();
  });

  it('refuses to create a completed appointment', () => {
    expect(() => assertCreatableStatus(Completed)).toThrow(
      StatusNotCreatableError,
    );
  });
});

describe('assertStatusTimely', () => {
  const times = { date: DATE, start: at(10), end: at(11) };

  it('completes a visit that has begun', () => {
    const now = { date: DATE, minutes: at(10, 30) };
    expect(() =>
      assertStatusTimely({ status: Completed, times, now }),
    ).not.toThrow();
  });

  it('refuses to complete a visit before it begins', () => {
    const now = { date: DATE, minutes: at(9) };
    expect(() => assertStatusTimely({ status: Completed, times, now })).toThrow(
      StatusNotAllowedNowError,
    );
  });
});

describe('assertCancellationReason', () => {
  it('accepts a cancelled appointment with a reason', () => {
    const appointment = buildAppointment({
      status: Cancelled,
      cancellationReason: 'Patient is ill',
    });
    expect(() => assertCancellationReason(appointment)).not.toThrow();
  });

  it('refuses a cancelled appointment without a reason', () => {
    const appointment = buildAppointment({ status: Cancelled });
    expect(() => assertCancellationReason(appointment)).toThrow(
      CancellationReasonRequiredError,
    );
  });
});

describe('clearStaleCancellationReason', () => {
  it('drops the reason when the appointment is not cancelled', () => {
    const appointment = buildAppointment({ cancellationReason: 'Old reason' });
    const cleared = clearStaleCancellationReason(appointment);
    expect(cleared.cancellationReason).toBeNull();
  });

  it('keeps the reason of a cancelled appointment', () => {
    const appointment = buildAppointment({
      status: Cancelled,
      cancellationReason: 'Patient is ill',
    });
    const cleared = clearStaleCancellationReason(appointment);
    expect(cleared.cancellationReason).toBe('Patient is ill');
  });
});

describe('assertDeletable', () => {
  it('deletes a scheduled appointment', () => {
    expect(() => assertDeletable(buildAppointment())).not.toThrow();
  });

  it('keeps a completed appointment', () => {
    const appointment = buildAppointment({ status: Completed });
    expect(() => assertDeletable(appointment)).toThrow(
      AppointmentNotDeletableError,
    );
  });
});

describe('assertDetailsEditable', () => {
  const current = buildAppointment({ status: Completed });

  it('edits the notes of a completed appointment', () => {
    const updated = { ...current, notes: 'Follow up in a month' };
    expect(() => assertDetailsEditable({ current, updated })).not.toThrow();
  });

  it('keeps the patient of a completed appointment', () => {
    const updated = { ...current, patientId: 'patient-2' };
    expect(() => assertDetailsEditable({ current, updated })).toThrow(
      AppointmentLockedError,
    );
  });
});

describe('assertWithinLimits', () => {
  const now = { date: DATE, minutes: at(9) };

  it('accepts a booking within the limits', () => {
    const times = { date: '2027-11-23', start: at(9, 5), end: at(9, 35) };
    expect(() => assertWithinLimits({ times, now })).not.toThrow();
  });

  it('refuses a booking that is too short', () => {
    const times = { date: DATE, start: at(9), end: at(9, 4) };
    expect(() => assertWithinLimits({ times, now })).toThrow(
      InvalidDurationError,
    );
  });

  it('refuses a booking off the time grid', () => {
    const times = { date: DATE, start: at(9, 3), end: at(9, 33) };
    expect(() => assertWithinLimits({ times, now })).toThrow(OffTimeGridError);
  });

  it('refuses a booking more than 12 months ahead', () => {
    const times = { date: '2027-11-24', start: at(9), end: at(9, 30) };
    expect(() => assertWithinLimits({ times, now })).toThrow(TooFarAheadError);
  });
});
