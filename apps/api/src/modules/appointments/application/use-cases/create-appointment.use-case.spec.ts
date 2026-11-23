import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { PatientNotFoundError } from '../../domain/errors/patient-not-found.error';
import {
  CreateAppointmentCommand,
  CreateAppointmentUseCase,
} from './create-appointment.use-case';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { buildPatientSummary, FakePatientLookup } from './patient-lookup.fake';

const at = (hours: number) => hours * 60;
const command: CreateAppointmentCommand = {
  patientId: 'patient-1',
  employeeId: 'employee-1',
  date: '2026-11-23',
  start: at(10),
  end: at(11),
};

function setup() {
  const appointments = new InMemoryAppointmentRepository();

  return {
    appointments,
    useCase: new CreateAppointmentUseCase(
      appointments,
      new FakePatientLookup(['patient-1']),
      new FakeEmployeeLookup(['employee-1']),
    ),
  };
}

describe('CreateAppointmentUseCase', () => {
  it('stores a scheduled appointment with empty details by default', async () => {
    const { appointments, useCase } = setup();

    const created = await useCase.execute(command);

    const stored = {
      ...command,
      id: 'created-1',
      status: AppointmentStatus.Scheduled,
      reason: null,
      notes: null,
      cancellationReason: null,
    };
    expect(created).toEqual({
      ...stored,
      patient: buildPatientSummary('patient-1'),
    });
    expect(appointments.all()).toEqual([stored]);
  });

  it('keeps the status and details given', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        ...command,
        status: AppointmentStatus.Confirmed,
        reason: 'Back pain',
        notes: 'Second visit',
        cancellationReason: null,
      }),
    ).resolves.toMatchObject({
      status: AppointmentStatus.Confirmed,
      reason: 'Back pain',
      notes: 'Second visit',
    });
  });

  it.each([
    ['an unknown patient', { patientId: 'patient-2' }, PatientNotFoundError],
    [
      'an unknown employee',
      { employeeId: 'employee-2' },
      EmployeeNotFoundError,
    ],
    ['a start after the end', { start: at(12) }, InvalidTimeRangeError],
  ])('rejects %s without storing', async (_label, change, error) => {
    const { appointments, useCase } = setup();

    await expect(
      useCase.execute({ ...command, ...change }),
    ).rejects.toBeInstanceOf(error);
    expect(appointments.all()).toEqual([]);
  });
});
