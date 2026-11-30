import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it, vi } from 'vitest';
import { InMemoryAppointmentRepository } from '../../adapters/out/persistence/in-memory-appointment.repository';
import { Appointment } from '../../domain/entities/appointment';
import { buildAppointment } from '../../domain/entities/appointment.fixture';
import { AppointmentLockedError } from '../../domain/errors/appointment-locked.error';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { AppointmentInPastError } from '../../domain/errors/appointment-in-past.error';
import { EmployeeBusyError } from '../../domain/errors/employee-busy.error';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { OutsideWorkingHoursError } from '../../domain/errors/outside-working-hours.error';
import { PatientBusyError } from '../../domain/errors/patient-busy.error';
import { PatientNotFoundError } from '../../domain/errors/patient-not-found.error';
import { CancellationReasonRequiredError } from '../../domain/errors/cancellation-reason-required.error';
import { OffTimeGridError } from '../../domain/errors/off-time-grid.error';
import { StatusNotAllowedNowError } from '../../domain/errors/status-not-allowed-now.error';
import { StatusTransitionNotAllowedError } from '../../domain/errors/status-transition-not-allowed.error';
import { FakeAppointmentBookingLock } from './appointment-booking-lock.fake';
import { FakeClinicClock } from './clinic-clock.fake';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { buildPatientSummary, FakePatientLookup } from './patient-lookup.fake';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';
import { UpdateAppointmentUseCase } from './update-appointment.use-case';
import { FakeWorkingHoursLookup } from './working-hours-lookup.fake';

const at = (hours: number) => hours * 60;
const appointment = buildAppointment({
  start: at(10),
  end: at(11),
  reason: 'Back pain',
});

function setup(others: Appointment[] = []) {
  const transactions = new FakeTransactionRunner();
  const appointments = new InMemoryAppointmentRepository(
    [appointment, ...others],
    transactions,
  );
  const workingHours = new FakeWorkingHoursLookup([
    { start: at(8), end: at(20) },
  ]);
  const bookingLock = new FakeAppointmentBookingLock(transactions);
  const clock = new FakeClinicClock();

  return {
    appointments,
    workingHours,
    bookingLock,
    clock,
    useCase: new UpdateAppointmentUseCase({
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

  // Two changes at once must not both check the status they read.
  it('reads the appointment with a lock, inside the transaction', async () => {
    const { appointments, useCase } = setup();

    await useCase.execute({ id: appointment.id, notes: 'Bring scans' });

    expect(appointments.lockedIds).toEqual([appointment.id]);
  });

  it('rejects the change when the appointment is gone by the write', async () => {
    const { appointments, useCase } = setup();
    vi.spyOn(appointments, 'update').mockResolvedValue(null);

    await expect(
      useCase.execute({ id: appointment.id, notes: 'Bring scans' }),
    ).rejects.toBeInstanceOf(AppointmentNotFoundError);
  });

  describe('booking checks', () => {
    const elsewhere = { patientId: 'patient-2', employeeId: 'employee-2' };

    it('does not clash with itself', async () => {
      const { useCase } = setup();

      await expect(
        useCase.execute({ id: appointment.id, end: at(12) }),
      ).resolves.toMatchObject({ end: at(12) });
    });

    it('rejects a move onto another appointment of the employee', async () => {
      const other = buildAppointment({
        id: 'other',
        patientId: 'patient-2',
        start: at(12),
        end: at(13),
      });
      const { appointments, useCase } = setup([other]);

      await expect(
        useCase.execute({ id: appointment.id, start: at(12), end: at(13) }),
      ).rejects.toBeInstanceOf(EmployeeBusyError);
      expect(appointments.all()).toEqual([appointment, other]);
    });

    it('rejects a move to an employee who is busy then', async () => {
      const { useCase } = setup([
        buildAppointment({
          id: 'other',
          ...elsewhere,
          start: at(10),
          end: at(11),
        }),
      ]);

      await expect(
        useCase.execute({ id: appointment.id, employeeId: 'employee-2' }),
      ).rejects.toBeInstanceOf(EmployeeBusyError);
    });

    it('rejects a move to a patient who is busy then', async () => {
      const { useCase } = setup([
        buildAppointment({
          id: 'other',
          ...elsewhere,
          start: at(10),
          end: at(11),
        }),
      ]);

      await expect(
        useCase.execute({ id: appointment.id, patientId: 'patient-2' }),
      ).rejects.toBeInstanceOf(PatientBusyError);
    });

    it('rejects a move outside working hours', async () => {
      const { useCase } = setup();

      await expect(
        useCase.execute({ id: appointment.id, start: at(19), end: at(21) }),
      ).rejects.toBeInstanceOf(OutsideWorkingHoursError);
    });

    it('locks the old and the new employee and patient', async () => {
      const { bookingLock, useCase } = setup();

      await useCase.execute({
        id: appointment.id,
        patientId: 'patient-2',
        employeeId: 'employee-2',
      });

      expect(bookingLock.locked).toEqual([
        {
          employeeIds: ['employee-1', 'employee-2'],
          patientIds: ['patient-1', 'patient-2'],
        },
      ]);
    });

    it('skips the checks when only details change', async () => {
      const { bookingLock, workingHours, useCase } = setup([
        buildAppointment({ id: 'clash', patientId: 'patient-2' }),
      ]);
      workingHours.set(
        { employeeId: 'employee-1', date: appointment.date },
        [],
      );

      await expect(
        useCase.execute({
          id: appointment.id,
          notes: 'Bring scans',
          status: AppointmentStatus.Confirmed,
        }),
      ).resolves.toMatchObject({ notes: 'Bring scans' });
      expect(bookingLock.locked).toEqual([]);
    });

    it('checks an appointment that holds its time again', async () => {
      const { useCase } = setup([
        buildAppointment({
          id: 'cancelled',
          status: AppointmentStatus.Cancelled,
          start: at(10),
          end: at(11),
        }),
        buildAppointment({
          id: 'booked-over',
          patientId: 'patient-2',
          start: at(10),
          end: at(11),
        }),
      ]);

      await expect(
        useCase.execute({
          id: 'cancelled',
          status: AppointmentStatus.Scheduled,
        }),
      ).rejects.toBeInstanceOf(EmployeeBusyError);
    });
  });

  describe('locked appointments', () => {
    it.each([
      AppointmentStatus.Completed,
      AppointmentStatus.Cancelled,
      AppointmentStatus.NoShow,
    ])('refuses to move a %s appointment', async (status) => {
      const locked = buildAppointment({
        id: 'locked',
        status,
        cancellationReason: 'Patient is ill',
      });
      const { appointments, useCase } = setup([locked]);

      await expect(
        useCase.execute({ id: 'locked', start: at(12), end: at(13) }),
      ).rejects.toBeInstanceOf(AppointmentLockedError);
      expect(appointments.all()[1]).toEqual(locked);
    });

    it('refuses to change the patient of a completed appointment', async () => {
      const { useCase } = setup([
        buildAppointment({ id: 'done', status: AppointmentStatus.Completed }),
      ]);

      await expect(
        useCase.execute({ id: 'done', patientId: 'patient-2' }),
      ).rejects.toBeInstanceOf(AppointmentLockedError);
    });

    it('restores a cancelled appointment and drops its reason', async () => {
      const { useCase } = setup();
      await useCase.execute({
        id: appointment.id,
        status: AppointmentStatus.Cancelled,
        cancellationReason: 'Patient is ill',
      });

      await expect(
        useCase.execute({
          id: appointment.id,
          status: AppointmentStatus.Scheduled,
          notes: 'Rebooked',
        }),
      ).resolves.toMatchObject({
        status: AppointmentStatus.Scheduled,
        notes: 'Rebooked',
        cancellationReason: null,
      });
    });
  });

  describe('status rules', () => {
    it('refuses a change the lifecycle does not allow', async () => {
      const { appointments, useCase } = setup();

      await expect(
        useCase.execute({
          id: appointment.id,
          status: AppointmentStatus.Completed,
        }),
      ).rejects.toBeInstanceOf(StatusTransitionNotAllowedError);
      expect(appointments.all()).toEqual([appointment]);
    });

    it('refuses a no-show before the visit begins', async () => {
      const { useCase } = setup();

      await expect(
        useCase.execute({
          id: appointment.id,
          status: AppointmentStatus.NoShow,
        }),
      ).rejects.toBeInstanceOf(StatusNotAllowedNowError);
    });

    it('refuses to cancel without a reason', async () => {
      const { useCase } = setup();

      await expect(
        useCase.execute({
          id: appointment.id,
          status: AppointmentStatus.Cancelled,
        }),
      ).rejects.toBeInstanceOf(CancellationReasonRequiredError);
    });

    it('completes an arrived visit once it has begun', async () => {
      const { clock, useCase } = setup([
        buildAppointment({ id: 'arrived', status: AppointmentStatus.Arrived }),
      ]);
      clock.set({ date: appointment.date, minutes: at(10) + 30 });

      await expect(
        useCase.execute({ id: 'arrived', status: AppointmentStatus.Completed }),
      ).resolves.toMatchObject({ status: AppointmentStatus.Completed });
    });
  });

  describe('booking limits', () => {
    it('refuses a move off the time grid', async () => {
      const { useCase } = setup();

      await expect(
        useCase.execute({ id: appointment.id, end: at(11) + 3 }),
      ).rejects.toBeInstanceOf(OffTimeGridError);
    });
  });

  describe('past times', () => {
    const today = appointment.date;

    it('refuses a move to a start before now', async () => {
      const { clock, useCase } = setup();
      clock.set({ date: today, minutes: at(9) });

      await expect(
        useCase.execute({ id: appointment.id, start: at(8), end: at(9) }),
      ).rejects.toBeInstanceOf(AppointmentInPastError);
    });

    it('refuses to move an appointment that has already started', async () => {
      const { clock, useCase } = setup();
      clock.set({ date: today, minutes: at(10) + 5 });

      await expect(
        useCase.execute({ id: appointment.id, start: at(14), end: at(15) }),
      ).rejects.toBeInstanceOf(AppointmentInPastError);
    });

    it('lets a past appointment change only its status and details', async () => {
      const { clock, useCase } = setup();
      clock.set({ date: '2026-12-01', minutes: 0 });

      await expect(
        useCase.execute({
          id: appointment.id,
          status: AppointmentStatus.NoShow,
          notes: 'Did not call',
        }),
      ).resolves.toMatchObject({ status: AppointmentStatus.NoShow });
    });
  });
});
