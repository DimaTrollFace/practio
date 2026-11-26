import { AppointmentStatus, checkIsBlockingTime } from '@practio/appointments';
import { DayOfWeek, parseTime } from '@practio/dates';
import { Role } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import {
  type AppointmentDetails,
  checkIsAppointmentOverlapping,
  checkIsWithinWorkingHours,
} from '../../modules/appointments/domain/entities/appointment';
import { resolveWorkingDays } from '../../modules/schedules/domain/entities/working-day';
import type { ClinicNow } from './clinic-now';
import {
  type DemoStaffMember,
  generateDemoAppointments,
} from './demo-appointments';

// A Thursday, just after noon.
const NOW: ClinicNow = { date: '2026-11-26', time: '12:10' };
const OVERRIDE_DATE = '2026-12-02';

const WEEKDAYS = [
  DayOfWeek.Monday,
  DayOfWeek.Tuesday,
  DayOfWeek.Wednesday,
  DayOfWeek.Thursday,
  DayOfWeek.Friday,
];

const DOCTOR: DemoStaffMember = {
  employeeId: 'doctor',
  role: Role.Doctor,
  weeklySlots: WEEKDAYS.flatMap((dayOfWeek) => [
    { dayOfWeek, start: '09:00', end: '13:00' },
    { dayOfWeek, start: '14:00', end: '18:00' },
  ]),
  overrides: [{ date: OVERRIDE_DATE, start: '09:00', end: '12:00' }],
};
const NURSE: DemoStaffMember = {
  employeeId: 'nurse',
  role: Role.Nurse,
  weeklySlots: WEEKDAYS.map((dayOfWeek) => ({
    dayOfWeek,
    start: '08:00',
    end: '16:00',
  })),
  overrides: [],
};
const STAFF = [DOCTOR, NURSE];
// Few patients, so they are often wanted twice at once.
const PATIENT_IDS = Array.from({ length: 12 }, (_, index) => `p${index}`);

const generate = () =>
  generateDemoAppointments({ staff: STAFF, patientIds: PATIENT_IDS, now: NOW });

interface IntervalsOnInput {
  member: DemoStaffMember;
  date: string;
}

// The member's hours on the date, by the schedules module's rules.
function intervalsOn({ member, date }: IntervalsOnInput) {
  const slots = member.weeklySlots.map((slot, index) => ({
    id: `${index}`,
    employeeId: member.employeeId,
    dayOfWeek: slot.dayOfWeek,
    start: parseTime(slot.start),
    end: parseTime(slot.end),
  }));
  const overrides = member.overrides.map((override, index) => ({
    id: `${index}`,
    employeeId: member.employeeId,
    date: override.date,
    start: parseTime(override.start),
    end: parseTime(override.end),
  }));
  const [day] = resolveWorkingDays({ dates: [date], slots, overrides });

  return day.intervals;
}

function findMember(employeeId: string): DemoStaffMember {
  const member = STAFF.find((candidate) => candidate.employeeId === employeeId);
  if (!member) throw new Error(`Unknown employee ${employeeId}`);

  return member;
}

type PartyKey = 'employeeId' | 'patientId';

interface FindOverlapsInput {
  appointments: AppointmentDetails[];
  key: PartyKey;
}

// Pairs of time-holding bookings of the same party that overlap.
function findOverlaps({ appointments, key }: FindOverlapsInput) {
  const holding = appointments.filter((appointment) =>
    checkIsBlockingTime(appointment.status),
  );

  return holding.flatMap((a, index) =>
    holding.slice(index + 1).filter((b) => {
      const isSameParty = a[key] === b[key];
      if (!isSameParty) return false;

      return checkIsAppointmentOverlapping(a, b);
    }),
  );
}

describe('generateDemoAppointments', () => {
  it('gives the same appointments for the same input', () => {
    expect(generate()).toEqual(generate());
  });

  it('books from twelve weeks back to three weeks ahead', () => {
    const dates = generate().map((appointment) => appointment.date);
    const [first, ...rest] = [...dates].sort();
    const last = rest.at(-1) ?? first;
    // Twelve weeks before NOW is 2026-09-03; three weeks after is 2026-12-17.
    const isWithinWindow = first >= '2026-09-03' && last <= '2026-12-17';
    const isReachingBack = first < '2026-09-10';
    const isReachingAhead = last > '2026-12-10';

    expect(isWithinWindow).toBe(true);
    expect(isReachingBack).toBe(true);
    expect(isReachingAhead).toBe(true);
  });

  it('never overlaps two time-holding bookings of one employee', () => {
    const appointments = generate();

    expect(findOverlaps({ appointments, key: 'employeeId' })).toEqual([]);
  });

  it('never overlaps two time-holding bookings of one patient', () => {
    const appointments = generate();

    expect(findOverlaps({ appointments, key: 'patientId' })).toEqual([]);
  });

  it('keeps every booking within its employee working hours', () => {
    const outside = generate().filter((appointment) => {
      const member = findMember(appointment.employeeId);
      const intervals = intervalsOn({ member, date: appointment.date });

      return !checkIsWithinWorkingHours(appointment, intervals);
    });

    expect(outside).toEqual([]);
  });

  it('books an override date only within the override', () => {
    const onOverride = generate().filter((appointment) => {
      const isDoctor = appointment.employeeId === DOCTOR.employeeId;
      const isOverrideDate = appointment.date === OVERRIDE_DATE;

      return isDoctor && isOverrideDate;
    });
    const latestEnd = Math.max(...onOverride.map((item) => item.end));

    expect(onOverride.length).toBeGreaterThan(0);
    expect(latestEnd).toBeLessThanOrEqual(parseTime('12:00'));
  });

  it('gives past bookings a finished status and later ones a waiting one', () => {
    const nowMinutes = parseTime(NOW.time);
    const finished = [
      AppointmentStatus.Completed,
      AppointmentStatus.Cancelled,
      AppointmentStatus.NoShow,
    ];
    const waiting = [
      AppointmentStatus.Scheduled,
      AppointmentStatus.Confirmed,
      AppointmentStatus.Cancelled,
    ];

    for (const appointment of generate()) {
      const isToday = appointment.date === NOW.date;
      const isEndedToday = isToday && appointment.end <= nowMinutes;
      const isPast = appointment.date < NOW.date || isEndedToday;
      const isUnderWay =
        isToday &&
        appointment.start <= nowMinutes &&
        nowMinutes < appointment.end;

      if (isPast) {
        expect(finished).toContain(appointment.status);
        continue;
      }
      if (isUnderWay) {
        expect(appointment.status).toBe(AppointmentStatus.Arrived);
        continue;
      }
      expect(waiting).toContain(appointment.status);
    }
  });

  it('gives a cancellation reason to cancelled bookings only', () => {
    for (const appointment of generate()) {
      const isCancelled = appointment.status === AppointmentStatus.Cancelled;
      const isReasonGiven = appointment.cancellationReason !== null;

      expect(isReasonGiven).toBe(isCancelled);
    }
  });

  it('uses only the given patients', () => {
    const unknown = generate().filter(
      (appointment) => !PATIENT_IDS.includes(appointment.patientId),
    );

    expect(unknown).toEqual([]);
  });
});
