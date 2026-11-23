import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { buildAppointment } from '../../domain/entities/appointment.fixture';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { PatientNotFoundError } from '../../domain/errors/patient-not-found.error';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { buildPatientSummary, FakePatientLookup } from './patient-lookup.fake';
import { UpdateAppointmentUseCase } from './update-appointment.use-case';

const at = (hours: number) => hours * 60;
const appointment = buildAppointment({
  start: at(10),
  end: at(11),
  reason: 'Back pain',
});

function setup() {
  const appointments = new InMemoryAppointmentRepository([appointment]);

  return {
    appointments,
    useCase: new UpdateAppointmentUseCase(
      appointments,
      new FakePatientLookup(['patient-1', 'patient-2']),
      new FakeEmployeeLookup(['employee-1', 'employee-2']),
    ),
  };
}

describe('UpdateAppointmentUseCase', () => {
  it('changes only the fields sent', async () => {
    const { appointments, useCase } = setup();

    const updated = await useCase.execute({
      id: appointment.id,
      status: AppointmentStatus.Cancelled,
      cancellationReason: 'Patient called',
      end: undefined,
    });

    const stored = {
      ...appointment,
      status: AppointmentStatus.Cancelled,
      cancellationReason: 'Patient called',
    };
    expect(updated).toEqual({
      ...stored,
      patient: buildPatientSummary('patient-1'),
    });
    expect(appointments.all()).toEqual([stored]);
  });

  it('clears a detail sent as null', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ id: appointment.id, reason: null }),
    ).resolves.toMatchObject({ reason: null });
  });

  it('moves the appointment to another patient and employee', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        id: appointment.id,
        patientId: 'patient-2',
        employeeId: 'employee-2',
      }),
    ).resolves.toMatchObject({
      patientId: 'patient-2',
      employeeId: 'employee-2',
      patient: buildPatientSummary('patient-2'),
    });
  });

  it.each([
    ['an unknown patient', { patientId: 'patient-3' }, PatientNotFoundError],
    [
      'an unknown employee',
      { employeeId: 'employee-3' },
      EmployeeNotFoundError,
    ],
    ['merged times out of order', { start: at(11) }, InvalidTimeRangeError],
  ])('rejects %s without storing', async (_label, change, error) => {
    const { appointments, useCase } = setup();

    await expect(
      useCase.execute({ id: appointment.id, ...change }),
    ).rejects.toBeInstanceOf(error);
    expect(appointments.all()).toEqual([appointment]);
  });

  it('rejects an unknown id', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ id: 'missing', status: AppointmentStatus.Arrived }),
    ).rejects.toBeInstanceOf(AppointmentNotFoundError);
  });
});
