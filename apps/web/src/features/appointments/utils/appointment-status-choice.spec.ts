import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import type { Appointment } from '../types/appointment';
import { checkIsStatusOffered } from './appointment-status-choice';

const { Scheduled, Confirmed, Arrived, Completed, Cancelled, NoShow } =
  AppointmentStatus;

function buildAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 'a1',
    patientId: 'p1',
    patient: { id: 'p1', firstName: 'Ann', lastName: 'Lee', middleName: null },
    employeeId: 'e1',
    date: '2026-11-23',
    startTime: '10:00',
    endTime: '10:30',
    status: Scheduled,
    reason: null,
    notes: null,
    cancellationReason: null,
    ...overrides,
  };
}

function offeredStatuses({
  appointment,
  minutes,
}: {
  appointment: Appointment | undefined;
  minutes: number;
}) {
  const now = { date: '2026-11-23', minutes };
  const statuses = Object.values(AppointmentStatus);

  return statuses.filter((status) =>
    checkIsStatusOffered({ appointment, status, now }),
  );
}

describe('checkIsStatusOffered', () => {
  it('offers a new appointment scheduled or confirmed', () => {
    expect(offeredStatuses({ appointment: undefined, minutes: 0 })).toEqual([
      Scheduled,
      Confirmed,
    ]);
  });

  it('offers a scheduled visit before it begins', () => {
    const appointment = buildAppointment();
    expect(offeredStatuses({ appointment, minutes: 9 * 60 })).toEqual([
      Scheduled,
      Confirmed,
      Arrived,
      Cancelled,
    ]);
  });

  it('offers a scheduled visit once it has begun', () => {
    const appointment = buildAppointment();
    expect(offeredStatuses({ appointment, minutes: 10 * 60 })).toEqual([
      Scheduled,
      Arrived,
      NoShow,
    ]);
  });

  it('offers an arrived visit only completion once it has begun', () => {
    const appointment = buildAppointment({ status: Arrived });
    expect(offeredStatuses({ appointment, minutes: 10 * 60 })).toEqual([
      Arrived,
      Completed,
    ]);
  });

  it('keeps a completed visit as it is', () => {
    const appointment = buildAppointment({ status: Completed });
    expect(offeredStatuses({ appointment, minutes: 11 * 60 })).toEqual([
      Completed,
    ]);
  });
});
