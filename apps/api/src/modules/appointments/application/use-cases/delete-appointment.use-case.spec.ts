import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { Appointment } from '../../domain/entities/appointment';
import { buildAppointment } from '../../domain/entities/appointment.fixture';
import { AppointmentNotDeletableError } from '../../domain/errors/appointment-not-deletable.error';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { DeleteAppointmentUseCase } from './delete-appointment.use-case';
import { FakeTransactionRunner } from './transaction-runner.fake';

function setup(existing: Appointment[] = []) {
  const appointments = new InMemoryAppointmentRepository(existing);
  const transactions = new FakeTransactionRunner();

  return {
    appointments,
    useCase: new DeleteAppointmentUseCase({ appointments, transactions }),
  };
}

describe('DeleteAppointmentUseCase', () => {
  it.each([AppointmentStatus.Scheduled, AppointmentStatus.Confirmed])(
    'deletes a %s appointment',
    async (status) => {
      const { appointments, useCase } = setup([
        buildAppointment({ id: 'kept' }),
        buildAppointment({ id: 'deleted', status }),
      ]);

      await useCase.execute('deleted');

      expect(appointments.all().map((row) => row.id)).toEqual(['kept']);
    },
  );

  it.each([
    AppointmentStatus.Arrived,
    AppointmentStatus.Completed,
    AppointmentStatus.Cancelled,
    AppointmentStatus.NoShow,
  ])('keeps a %s appointment', async (status) => {
    const { appointments, useCase } = setup([
      buildAppointment({ id: 'history', status }),
    ]);

    await expect(useCase.execute('history')).rejects.toBeInstanceOf(
      AppointmentNotDeletableError,
    );
    expect(appointments.all()).toHaveLength(1);
  });

  it('rejects an unknown id', async () => {
    const { useCase } = setup();

    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(
      AppointmentNotFoundError,
    );
  });
});
