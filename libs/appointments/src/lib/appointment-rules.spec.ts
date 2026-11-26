import { AppointmentStatus } from './appointment-status.js';
import {
  type AppointmentRecord,
  checkIsCancellationReasonValid,
  checkIsDetailsEditable,
  checkIsStatusTimely,
  checkIsWithinBookingHorizon,
  lockedFieldsOf,
} from './appointment-rules.js';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;
const DATE = '2026-11-23';
const { Scheduled, Confirmed, Arrived, Completed, Cancelled, NoShow } =
  AppointmentStatus;

function buildRecord(
  overrides: Partial<AppointmentRecord> = {},
): AppointmentRecord {
  return {
    status: Scheduled,
    patientId: 'patient-1',
    employeeId: 'employee-1',
    date: DATE,
    start: at(10),
    end: at(11),
    reason: null,
    notes: null,
    cancellationReason: null,
    ...overrides,
  };
}

describe('checkIsStatusTimely', () => {
  const slot = { date: DATE, start: at(10), end: at(11) };
  const before = { date: DATE, minutes: at(9) };
  const atStart = { date: DATE, minutes: at(10) };
  const nextDay = { date: '2026-11-24', minutes: at(9) };
  const dayBefore = { date: '2026-11-22', minutes: at(18) };

  it.each([
    ['arrived on the day before the start', Arrived, before],
    ['arrived on the day after the start', Arrived, atStart],
    ['completed at the start', Completed, atStart],
    ['no-show the next day', NoShow, nextDay],
    ['scheduled before the start', Scheduled, before],
    ['confirmed the day before', Confirmed, dayBefore],
    ['cancelled before the start', Cancelled, before],
  ])('allows %s', (_label, status, now) => {
    expect(checkIsStatusTimely({ status, slot, now })).toBe(true);
  });

  it.each([
    ['arrived the day before', Arrived, dayBefore],
    ['arrived the next day', Arrived, nextDay],
    ['completed before the start', Completed, before],
    ['no-show the day before', NoShow, dayBefore],
    ['scheduled once started', Scheduled, atStart],
    ['confirmed the next day', Confirmed, nextDay],
    ['cancelled once started', Cancelled, atStart],
  ])('refuses %s', (_label, status, now) => {
    expect(checkIsStatusTimely({ status, slot, now })).toBe(false);
  });
});

describe('checkIsCancellationReasonValid', () => {
  it('accepts a cancelled appointment with a reason', () => {
    expect(
      checkIsCancellationReasonValid({
        status: Cancelled,
        cancellationReason: 'Patient is ill',
      }),
    ).toBe(true);
  });

  it.each([null, '', '   '])(
    'refuses a cancelled appointment with reason %j',
    (cancellationReason) => {
      expect(
        checkIsCancellationReasonValid({
          status: Cancelled,
          cancellationReason,
        }),
      ).toBe(false);
    },
  );

  it('ignores other statuses', () => {
    expect(
      checkIsCancellationReasonValid({
        status: Scheduled,
        cancellationReason: null,
      }),
    ).toBe(true);
  });
});

describe('lockedFieldsOf', () => {
  it.each([Scheduled, Confirmed, Arrived])(
    'locks nothing when %s',
    (status) => {
      expect(lockedFieldsOf(status)).toEqual([]);
    },
  );

  it.each([Completed, NoShow])('locks the placement when %s', (status) => {
    expect(lockedFieldsOf(status)).toEqual([
      'date',
      'start',
      'end',
      'employeeId',
      'patientId',
    ]);
  });
});

describe('checkIsDetailsEditable', () => {
  it.each([Completed, NoShow])(
    'keeps the patient of a %s appointment',
    (status) => {
      const current = buildRecord({ status });
      const updated = { ...current, patientId: 'patient-2' };
      expect(checkIsDetailsEditable({ current, updated })).toBe(false);
    },
  );

  it('edits the notes of a completed appointment', () => {
    const current = buildRecord({ status: Completed });
    const updated = { ...current, notes: 'Follow up in a month' };
    expect(checkIsDetailsEditable({ current, updated })).toBe(true);
  });

  it('changes the patient of a scheduled appointment', () => {
    const current = buildRecord();
    const updated = { ...current, patientId: 'patient-2' };
    expect(checkIsDetailsEditable({ current, updated })).toBe(true);
  });

  describe('when cancelled', () => {
    const current = buildRecord({
      status: Cancelled,
      cancellationReason: 'Patient is ill',
    });

    it.each([
      ['notes', { notes: 'Called back' }],
      ['cancellation reason', { cancellationReason: 'Clinic closed' }],
      ['status', { status: Scheduled, cancellationReason: null }],
    ])('changes the %s', (_label, change) => {
      const updated = { ...current, ...change };
      expect(checkIsDetailsEditable({ current, updated })).toBe(true);
    });

    it.each([
      ['patient', { patientId: 'patient-2' }],
      ['reason', { reason: 'Check-up' }],
      ['start', { start: at(12) }],
    ])('keeps the %s', (_label, change) => {
      const updated = { ...current, ...change };
      expect(checkIsDetailsEditable({ current, updated })).toBe(false);
    });
  });
});

describe('checkIsWithinBookingHorizon', () => {
  const now = { date: DATE, minutes: at(9) };

  it('allows exactly 12 months ahead', () => {
    expect(checkIsWithinBookingHorizon({ date: '2027-11-23', now })).toBe(true);
  });

  it('refuses a day more', () => {
    expect(checkIsWithinBookingHorizon({ date: '2027-11-24', now })).toBe(
      false,
    );
  });
});
