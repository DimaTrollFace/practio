import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import type { Appointment } from '../types/appointment';
import { checkIsAppointmentDeletable } from './appointment-deletable';
import { lockedFormFieldsOf } from './appointment-locked-fields';

function buildAppointment(status: AppointmentStatus): Appointment {
  return {
    id: 'a1',
    patientId: 'p1',
    patient: { id: 'p1', firstName: 'Ann', lastName: 'Lee', middleName: null },
    employeeId: 'e1',
    date: '2026-11-23',
    startTime: '10:00',
    endTime: '10:30',
    status,
    reason: null,
    notes: null,
    cancellationReason: null,
  };
}

describe('lockedFormFieldsOf', () => {
  it('locks nothing while creating', () => {
    expect([...lockedFormFieldsOf(undefined)]).toEqual([]);
  });

  it('locks nothing of a scheduled appointment', () => {
    const appointment = buildAppointment(AppointmentStatus.Scheduled);
    expect([...lockedFormFieldsOf(appointment)]).toEqual([]);
  });

  it('locks where, when and with whom a completed visit happened', () => {
    const appointment = buildAppointment(AppointmentStatus.Completed);
    expect([...lockedFormFieldsOf(appointment)]).toEqual([
      'date',
      'startTime',
      'endTime',
      'employeeId',
      'patientId',
    ]);
  });

  it('leaves a cancelled appointment its notes, reason and status', () => {
    const appointment = buildAppointment(AppointmentStatus.Cancelled);
    expect([...lockedFormFieldsOf(appointment)]).toEqual([
      'patientId',
      'employeeId',
      'date',
      'startTime',
      'endTime',
      'reason',
    ]);
  });
});

describe('checkIsAppointmentDeletable', () => {
  it.each([AppointmentStatus.Scheduled, AppointmentStatus.Confirmed])(
    'deletes a %s appointment',
    (status) => {
      expect(checkIsAppointmentDeletable(buildAppointment(status))).toBe(true);
    },
  );

  it('keeps a completed appointment', () => {
    const appointment = buildAppointment(AppointmentStatus.Completed);
    expect(checkIsAppointmentDeletable(appointment)).toBe(false);
  });

  it('has nothing to delete while creating', () => {
    expect(checkIsAppointmentDeletable(undefined)).toBe(false);
  });
});
