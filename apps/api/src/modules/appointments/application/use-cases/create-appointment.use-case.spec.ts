import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { Appointment } from '../../domain/entities/appointment';
import { buildAppointment } from '../../domain/entities/appointment.fixture';
import { AppointmentInPastError } from '../../domain/errors/appointment-in-past.error';
import { EmployeeBusyError } from '../../domain/errors/employee-busy.error';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { OutsideWorkingHoursError } from '../../domain/errors/outside-working-hours.error';
import { PatientBusyError } from '../../domain/errors/patient-busy.error';
import { PatientNotFoundError } from '../../domain/errors/patient-not-found.error';
import { InvalidDurationError } from '../../domain/errors/invalid-duration.error';
import { OffTimeGridError } from '../../domain/errors/off-time-grid.error';
import { StatusNotCreatableError } from '../../domain/errors/status-not-creatable.error';
import { TooFarAheadError } from '../../domain/errors/too-far-ahead.error';
import { FakeAppointmentBookingLock } from './appointment-booking-lock.fake';
import { FakeClinicClock } from './clinic-clock.fake';
import {
  CreateAppointmentCommand,
  CreateAppointmentUseCase,
} from './create-appointment.use-case';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { buildPatientSummary, FakePatientLookup } from './patient-lookup.fake';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';
import { FakeWorkingHoursLookup } from './working-hours-lookup.fake';

const at = (hours: number) => hours * 60;
const command: CreateAppointmentCommand = {
  patientId: 'patient-1',
  employeeId: 'employee-1',
  date: '2026-11-23',
  start: at(10),
  end: at(11),
};

function setup(existing: Appointment[] = []) {
  const appointments = new InMemoryAppointmentRepository(existing);
  const workingHours = new FakeWorkingHoursLookup([
    { start: at(8), end: at(20) },
  ]);
  const transactions = new FakeTransactionRunner();
  const bookingLock = new FakeAppointmentBookingLock(transactions);
  const clock = new FakeClinicClock();

  return {
    appointments,
    workingHours,
    bookingLock,
    clock,
    useCase: new CreateAppointmentUseCase({
      appointments,
      patients: new FakePatientLookup(['patient-1', 'patient-2']),
      employees: new FakeEmployeeLookup(['employee-1', 'employee-2']),
      workingHours,
      transactions,
      bookingLock,
      clock,
    }),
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
      }),
    ).resolves.toMatchObject({
      status: AppointmentStatus.Confirmed,
      reason: 'Back pain',
      notes: 'Second visit',
    });
  });

  it.each([
    ['an unknown patient', { patientId: 'patient-3' }, PatientNotFoundError],
    [
      'an unknown employee',
      { employeeId: 'employee-3' },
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

  it("locks the booking's employee and patient inside the transaction", async () => {
    const { bookingLock, useCase } = setup();

    await useCase.execute(command);

    expect(bookingLock.locked).toEqual([
      { employeeIds: ['employee-1'], patientIds: ['patient-1'] },
    ]);
  });

  describe('overlaps', () => {
    const otherPatient = { patientId: 'patient-2' };
    const otherEmployee = { employeeId: 'employee-2' };

    it.each([
      ['the employee', otherPatient, EmployeeBusyError],
      ['the patient', otherEmployee, PatientBusyError],
      ['both, reporting the employee', {}, EmployeeBusyError],
    ])('rejects a clash with %s', async (_label, change, error) => {
      const existing = buildAppointment({
        ...change,
        id: 'existing',
        start: at(10) + 30,
        end: at(12),
      });
      const { appointments, useCase } = setup([existing]);

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(error);
      expect(appointments.all()).toEqual([existing]);
    });

    it('accepts appointments that only touch', async () => {
      const { appointments, useCase } = setup([
        buildAppointment({ id: 'before', start: at(9), end: at(10) }),
        buildAppointment({ id: 'after', start: at(11), end: at(12) }),
      ]);

      await useCase.execute(command);

      expect(appointments.all()).toHaveLength(3);
    });

    it('accepts a clash with another employee and patient, or another date', async () => {
      const { appointments, useCase } = setup([
        buildAppointment({ id: 'others', ...otherPatient, ...otherEmployee }),
        buildAppointment({ id: 'tomorrow', date: '2026-11-24' }),
      ]);

      await useCase.execute(command);

      expect(appointments.all()).toHaveLength(3);
    });

    it.each([AppointmentStatus.Cancelled, AppointmentStatus.NoShow])(
      'ignores an existing %s appointment',
      async (status) => {
        const { appointments, useCase } = setup([
          buildAppointment({ id: 'freed', status }),
        ]);

        await useCase.execute(command);

        expect(appointments.all()).toHaveLength(2);
      },
    );
  });

  describe('working hours', () => {
    it.each([
      ['before work', { start: at(7) + 30, end: at(8) + 30 }],
      ['after work', { start: at(19) + 30, end: at(20) + 30 }],
    ])('rejects an appointment %s', async (_label, change) => {
      const { appointments, useCase } = setup();

      await expect(
        useCase.execute({ ...command, ...change }),
      ).rejects.toBeInstanceOf(OutsideWorkingHoursError);
      expect(appointments.all()).toEqual([]);
    });

    it('rejects an appointment on a day off', async () => {
      const { workingHours, useCase } = setup();
      workingHours.set({ employeeId: 'employee-1', date: command.date }, []);

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        OutsideWorkingHoursError,
      );
    });

    it('accepts an appointment across intervals that touch', async () => {
      const { workingHours, useCase } = setup();
      workingHours.set({ employeeId: 'employee-1', date: command.date }, [
        { start: at(9), end: at(10) + 30 },
        { start: at(10) + 30, end: at(13) },
      ]);

      await expect(useCase.execute(command)).resolves.toMatchObject({
        start: at(10),
        end: at(11),
      });
    });
  });

  describe('status', () => {
    it.each([
      AppointmentStatus.Arrived,
      AppointmentStatus.Completed,
      AppointmentStatus.Cancelled,
      AppointmentStatus.NoShow,
    ])('refuses to create a %s appointment', async (status) => {
      const { appointments, useCase } = setup();

      await expect(
        useCase.execute({ ...command, status }),
      ).rejects.toBeInstanceOf(StatusNotCreatableError);
      expect(appointments.all()).toEqual([]);
    });

    it('drops a cancellation reason sent with a new appointment', async () => {
      const { useCase } = setup();

      await expect(
        useCase.execute({ ...command, cancellationReason: 'Typo' }),
      ).resolves.toMatchObject({ cancellationReason: null });
    });
  });

  describe('booking limits', () => {
    it.each([
      ['too short', { end: at(10) + 4 }, InvalidDurationError],
      ['too long', { start: at(8), end: at(16) + 5 }, InvalidDurationError],
      ['off the time grid', { start: at(10) + 3 }, OffTimeGridError],
      ['over 12 months ahead', { date: '2027-01-02' }, TooFarAheadError],
    ])('rejects a booking %s', async (_label, change, error) => {
      const { appointments, useCase } = setup();

      await expect(
        useCase.execute({ ...command, ...change }),
      ).rejects.toBeInstanceOf(error);
      expect(appointments.all()).toEqual([]);
    });
  });

  describe('past times', () => {
    it('rejects a start before now in the clinic', async () => {
      const { appointments, clock, useCase } = setup();
      clock.set({ date: command.date, minutes: at(10) + 1 });

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        AppointmentInPastError,
      );
      expect(appointments.all()).toEqual([]);
    });

    it('accepts a start at now', async () => {
      const { clock, useCase } = setup();
      clock.set({ date: command.date, minutes: at(10) });

      await expect(useCase.execute(command)).resolves.toMatchObject({
        start: at(10),
      });
    });
  });
});
