import { describe, expect, it } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { buildAppointment } from '../../domain/entities/appointment.fixture';
import { InvalidDateRangeError } from '../../domain/errors/invalid-date-range.error';
import { ListAppointmentsUseCase } from './list-appointments.use-case';
import { buildPatientSummary, FakePatientLookup } from './patient-lookup.fake';

const at = (hours: number) => hours * 60;
const WEEK = { from: '2026-11-23', to: '2026-11-29' };

describe('ListAppointmentsUseCase', () => {
  it('returns every appointment in the period with its patient, both ends included', async () => {
    const monday = buildAppointment({ id: 'monday', date: '2026-11-23' });
    const sundayLate = buildAppointment({
      id: 'sunday-late',
      date: '2026-11-29',
      start: at(15),
      end: at(16),
      patientId: 'patient-2',
      employeeId: 'employee-2',
    });
    const sundayEarly = buildAppointment({
      id: 'sunday-early',
      date: '2026-11-29',
      start: at(9),
      end: at(10),
    });
    const before = buildAppointment({ id: 'before', date: '2026-11-22' });
    const after = buildAppointment({ id: 'after', date: '2026-11-30' });
    const useCase = new ListAppointmentsUseCase(
      new InMemoryAppointmentRepository([
        sundayLate,
        before,
        monday,
        after,
        sundayEarly,
      ]),
      new FakePatientLookup(['patient-1', 'patient-2']),
    );

    await expect(useCase.execute(WEEK)).resolves.toEqual([
      { ...monday, patient: buildPatientSummary('patient-1') },
      { ...sundayEarly, patient: buildPatientSummary('patient-1') },
      { ...sundayLate, patient: buildPatientSummary('patient-2') },
    ]);
  });

  it('looks the patients up once, without repeats', async () => {
    const patients = new FakePatientLookup(['patient-1']);
    const useCase = new ListAppointmentsUseCase(
      new InMemoryAppointmentRepository([
        buildAppointment({ id: 'a' }),
        buildAppointment({ id: 'b' }),
      ]),
      patients,
    );

    await useCase.execute(WEEK);

    expect(patients.summaryCalls).toEqual([['patient-1']]);
  });

  it('skips the lookup for an empty period', async () => {
    const patients = new FakePatientLookup([]);
    const useCase = new ListAppointmentsUseCase(
      new InMemoryAppointmentRepository(),
      patients,
    );

    await expect(useCase.execute(WEEK)).resolves.toEqual([]);
    expect(patients.summaryCalls).toEqual([]);
  });

  it('rejects an invalid period', async () => {
    const useCase = new ListAppointmentsUseCase(
      new InMemoryAppointmentRepository(),
      new FakePatientLookup([]),
    );

    await expect(
      useCase.execute({ from: '2026-11-24', to: '2026-11-23' }),
    ).rejects.toBeInstanceOf(InvalidDateRangeError);
  });
});
