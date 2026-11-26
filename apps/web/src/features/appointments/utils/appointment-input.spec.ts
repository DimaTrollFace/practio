import { AppointmentStatus } from '@practio/appointments';
import { dayjs } from '@practio/dates';
import { ValidationError } from 'yup';
import { describe, expect, it } from 'vitest';
import type { Appointment } from '../types/appointment';
import {
  appointmentFormDefaults,
  appointmentInputSchema,
  toAppointmentBody,
} from './appointment-input';

const valid = {
  patientId: 'p1',
  employeeId: 'e1',
  date: dayjs('2026-11-23'),
  startTime: '10:00',
  endTime: '10:30',
  status: AppointmentStatus.Scheduled,
  reason: '',
  notes: '',
  cancellationReason: '',
};

async function invalidPaths(values: Record<string, unknown>) {
  try {
    await appointmentInputSchema.validate(values, { abortEarly: false });
    return [];
  } catch (error) {
    return [
      ...new Set((error as ValidationError).inner.map((inner) => inner.path)),
    ];
  }
}

describe('appointmentInputSchema', () => {
  it('starts a new appointment blank and scheduled', () => {
    expect(appointmentFormDefaults).toEqual({
      patientId: null,
      employeeId: null,
      date: null,
      startTime: '',
      endTime: '',
      status: AppointmentStatus.Scheduled,
      reason: '',
      notes: '',
      cancellationReason: '',
    });
  });

  it('accepts a complete appointment', async () => {
    expect(await invalidPaths(valid)).toEqual([]);
  });

  it('requires the patient, employee, date and times', async () => {
    expect(await invalidPaths(appointmentFormDefaults)).toEqual([
      'patientId',
      'employeeId',
      'date',
      'startTime',
      'endTime',
    ]);
  });

  it('rejects an end that is not after the start', async () => {
    expect(
      await invalidPaths({ ...valid, startTime: '10:00', endTime: '10:00' }),
    ).toEqual(['endTime']);
    expect(
      await invalidPaths({ ...valid, startTime: '10:00', endTime: '09:30' }),
    ).toEqual(['endTime']);
  });

  it('rejects times off the 5-minute grid', async () => {
    expect(
      await invalidPaths({ ...valid, startTime: '10:03', endTime: '10:31' }),
    ).toEqual(['startTime', 'endTime']);
  });

  it('rejects an appointment longer than 8 hours', async () => {
    expect(
      await invalidPaths({ ...valid, startTime: '08:00', endTime: '16:05' }),
    ).toEqual(['endTime']);
  });

  it('allows exactly 8 hours', async () => {
    expect(
      await invalidPaths({ ...valid, startTime: '08:00', endTime: '16:00' }),
    ).toEqual([]);
  });

  describe('booking horizon', () => {
    const now = { date: '2026-11-23', minutes: 0 };

    async function checkIsDateValid(date: string) {
      const values = { ...valid, date: dayjs(date) };
      const isValid = await appointmentInputSchema.isValid(values, {
        context: { now },
      });

      return isValid;
    }

    it('accepts a date 12 months ahead', async () => {
      const isValid = await checkIsDateValid('2027-11-23');
      expect(isValid).toBe(true);
    });

    it('rejects a date further ahead', async () => {
      const isValid = await checkIsDateValid('2027-11-24');
      expect(isValid).toBe(false);
    });

    it('is not checked without now', async () => {
      const values = { ...valid, date: dayjs('2030-01-01') };
      const isValid = await appointmentInputSchema.isValid(values);
      expect(isValid).toBe(true);
    });
  });

  it('requires a reason for a cancelled appointment', async () => {
    const cancelled = { ...valid, status: AppointmentStatus.Cancelled };
    expect(await invalidPaths(cancelled)).toEqual(['cancellationReason']);
    expect(
      await invalidPaths({
        ...cancelled,
        cancellationReason: 'Patient is ill',
      }),
    ).toEqual([]);
  });

  it('rejects malformed times and an unknown status', async () => {
    expect(
      await invalidPaths({ ...valid, startTime: '9am', status: 'lost' }),
    ).toEqual(['startTime', 'status']);
  });

  it('casts a loaded appointment to form values', () => {
    const appointment: Appointment = {
      id: 'a1',
      patientId: 'p1',
      patient: {
        id: 'p1',
        firstName: 'Ada',
        lastName: 'Lovelace',
        middleName: null,
      },
      employeeId: 'e1',
      date: '2026-11-23',
      startTime: '10:00',
      endTime: '10:30',
      status: AppointmentStatus.Confirmed,
      reason: null,
      notes: 'Bring results',
      cancellationReason: null,
    };

    const values = appointmentInputSchema.cast(appointment, {
      stripUnknown: true,
    });

    expect(values).toEqual({
      ...valid,
      status: AppointmentStatus.Confirmed,
      notes: 'Bring results',
      date: expect.anything(),
    });
    expect(values.date.format('YYYY-MM-DD')).toBe('2026-11-23');
  });

  it('casts a calendar prefill over the defaults', () => {
    const values = appointmentInputSchema.cast(
      {
        employeeId: 'e1',
        date: '2026-11-23',
        startTime: '10:00',
        endTime: '10:30',
      },
      { assert: false },
    );

    expect(values).toEqual({
      ...appointmentFormDefaults,
      employeeId: 'e1',
      date: expect.anything(),
      startTime: '10:00',
      endTime: '10:30',
    });
    expect(values.date.format('YYYY-MM-DD')).toBe('2026-11-23');
  });
});

describe('toAppointmentBody', () => {
  it('sends blanks as null and the day as YYYY-MM-DD', () => {
    expect(toAppointmentBody({ ...valid, reason: 'Check-up' })).toEqual({
      patientId: 'p1',
      employeeId: 'e1',
      date: '2026-11-23',
      startTime: '10:00',
      endTime: '10:30',
      status: AppointmentStatus.Scheduled,
      reason: 'Check-up',
      notes: null,
      cancellationReason: null,
    });
  });

  it('keeps the cancellation reason only for a cancelled appointment', () => {
    const withReason = { ...valid, cancellationReason: 'Sick' };

    expect(toAppointmentBody(withReason).cancellationReason).toBeNull();
    expect(
      toAppointmentBody({
        ...withReason,
        status: AppointmentStatus.Cancelled,
      }).cancellationReason,
    ).toBe('Sick');
  });
});
