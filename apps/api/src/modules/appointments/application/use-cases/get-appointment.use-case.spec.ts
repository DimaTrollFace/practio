import { describe, expect, it } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { buildAppointment } from '../../domain/entities/appointment.fixture';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { GetAppointmentUseCase } from './get-appointment.use-case';
import { buildPatientSummary, FakePatientLookup } from './patient-lookup.fake';

describe('GetAppointmentUseCase', () => {
  const appointment = buildAppointment();
  const useCase = new GetAppointmentUseCase(
    new InMemoryAppointmentRepository([appointment]),
    new FakePatientLookup(['patient-1']),
  );

  it('returns the appointment with its patient', async () => {
    await expect(useCase.execute(appointment.id)).resolves.toEqual({
      ...appointment,
      patient: buildPatientSummary('patient-1'),
    });
  });

  it('rejects an unknown id', async () => {
    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(
      AppointmentNotFoundError,
    );
  });
});
