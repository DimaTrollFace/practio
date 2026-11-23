import { describe, expect, it } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { buildAppointment } from '../../domain/entities/appointment.fixture';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { DeleteAppointmentUseCase } from './delete-appointment.use-case';

describe('DeleteAppointmentUseCase', () => {
  it('deletes the appointment', async () => {
    const appointments = new InMemoryAppointmentRepository([
      buildAppointment({ id: 'kept' }),
      buildAppointment({ id: 'deleted' }),
    ]);

    await new DeleteAppointmentUseCase(appointments).execute('deleted');

    expect(appointments.all().map((row) => row.id)).toEqual(['kept']);
  });

  it('rejects an unknown id', async () => {
    await expect(
      new DeleteAppointmentUseCase(new InMemoryAppointmentRepository()).execute(
        'missing',
      ),
    ).rejects.toBeInstanceOf(AppointmentNotFoundError);
  });
});
