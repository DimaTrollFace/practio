import { TransactionRunner } from '../../../../shared/transaction-runner';
import {
  Appointment,
  AppointmentDetails,
  assertCancellationReason,
  assertDetailsEditable,
  assertMovable,
  assertNotInPast,
  assertStatusTimely,
  assertTransitionAllowed,
  assertValidAppointmentTimes,
  assertWithinLimits,
  checkIsBlockingTime,
  checkIsMove,
  clearStaleCancellationReason,
} from '../../domain/entities/appointment';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { PatientNotFoundError } from '../../domain/errors/patient-not-found.error';
import { AppointmentView, toViews } from '../appointment-view';
import { AppointmentBookingLock } from '../ports/out/appointment-booking-lock';
import { AppointmentRepository } from '../ports/out/appointment.repository';
import { ClinicClock } from '../ports/out/clinic-clock';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { PatientLookup } from '../ports/out/patient-lookup';
import { WorkingHoursLookup } from '../ports/out/working-hours-lookup';
import { assertBookable } from './assert-bookable';

// Fields left out keep their current value; null clears an optional detail.
export interface UpdateAppointmentCommand extends Partial<AppointmentDetails> {
  id: string;
}

export interface UpdateAppointmentDeps {
  appointments: AppointmentRepository;
  patients: PatientLookup;
  employees: EmployeeLookup;
  workingHours: WorkingHoursLookup;
  transactions: TransactionRunner;
  bookingLock: AppointmentBookingLock;
  clock: ClinicClock;
}

// Fields that decide where the appointment sits in the calendar.
const PLACEMENT_FIELDS = [
  'date',
  'start',
  'end',
  'employeeId',
  'patientId',
] as const satisfies readonly (keyof AppointmentDetails)[];

export class UpdateAppointmentUseCase {
  constructor(private readonly deps: UpdateAppointmentDeps) {}

  async execute(command: UpdateAppointmentCommand): Promise<AppointmentView> {
    const { appointments, patients, transactions } = this.deps;
    const saved = await transactions.run(async () => {
      // Locked first: two changes at once would both check the status they
      // read, and the second write would undo the first.
      const current = await appointments.findByIdForUpdate(command.id);
      if (!current) throw new AppointmentNotFoundError();

      return this.apply(current, command);
    });
    const [view] = await toViews([saved], patients);

    return view;
  }

  private async apply(
    current: Appointment,
    command: UpdateAppointmentCommand,
  ): Promise<Appointment> {
    const { appointments, patients, employees, bookingLock, clock } = this.deps;
    const given = Object.fromEntries(
      Object.entries(command).filter(
        ([key, value]) => key !== 'id' && value !== undefined,
      ),
    ) as Partial<AppointmentDetails>;
    const merged: Appointment = { ...current, ...given };
    const updated = clearStaleCancellationReason(merged);
    assertValidAppointmentTimes(updated);
    assertCancellationReason(updated);

    const now = await clock.now();

    // A status follows the lifecycle and fits the moment it is set: a visit
    // is completed or missed once it has begun, never before.
    const isStatusChanged = updated.status !== current.status;
    if (isStatusChanged) {
      assertTransitionAllowed({ from: current.status, to: updated.status });
      assertStatusTimely({ status: updated.status, times: updated, now });
    }

    // As on the calendar: a finished or called-off appointment stays put, and
    // nothing moves out of or into the past. A status or detail change alone
    // is not a move, so a past visit can still be completed.
    if (checkIsMove(current, updated)) {
      assertMovable(current);
      assertNotInPast(current, now);
      assertNotInPast(updated, now);
      assertWithinLimits({ times: updated, now });
    }

    // Completed and no-show visits keep their patient; a cancelled one
    // changes only its notes, its reason or its status.
    assertDetailsEditable({ current, updated });

    const isPatientChanged = updated.patientId !== current.patientId;
    if (isPatientChanged) {
      const isPatientExisting = await patients.checkIsExisting(
        updated.patientId,
      );
      if (!isPatientExisting) throw new PatientNotFoundError();
    }

    const isEmployeeChanged = updated.employeeId !== current.employeeId;
    if (isEmployeeChanged) {
      const isEmployeeExisting = await employees.checkIsExisting(
        updated.employeeId,
      );
      if (!isEmployeeExisting) throw new EmployeeNotFoundError();
    }

    // Only a change that moves the appointment, or makes it hold its time
    // again, is checked: editing notes must not fail because the employee's
    // hours changed after it was booked.
    if (checkIsBookingCheckNeeded(current, updated)) {
      // The lock makes a concurrent booking of the same employees or patients
      // wait, so the overlap check still holds when the change is written.
      await bookingLock.lock({
        employeeIds: [current.employeeId, updated.employeeId],
        patientIds: [current.patientId, updated.patientId],
      });
      await assertBookable(updated, { ...this.deps, excludeId: updated.id });
    }

    const saved = await appointments.update(updated);
    if (!saved) throw new AppointmentNotFoundError();

    return saved;
  }
}

function checkIsBookingCheckNeeded(current: Appointment, updated: Appointment) {
  if (!checkIsBlockingTime(updated.status)) return false;
  if (!checkIsBlockingTime(current.status)) return true;

  return PLACEMENT_FIELDS.some((field) => current[field] !== updated[field]);
}
