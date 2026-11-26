import { AppointmentStatus } from '@practio/appointments';
import { TransactionRunner } from '../../../../shared/transaction-runner';
import {
  AppointmentDetails,
  assertCreatableStatus,
  assertNotInPast,
  assertValidAppointmentTimes,
  assertWithinLimits,
} from '../../domain/entities/appointment';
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

type OptionalDetail = 'status' | 'reason' | 'notes' | 'cancellationReason';

// A new appointment is scheduled unless told otherwise; details left out are
// null. It may only start scheduled or confirmed, so it has no cancellation
// reason.
export type CreateAppointmentCommand = Omit<
  AppointmentDetails,
  OptionalDetail
> &
  Partial<Pick<AppointmentDetails, OptionalDetail>>;

export interface CreateAppointmentDeps {
  appointments: AppointmentRepository;
  patients: PatientLookup;
  employees: EmployeeLookup;
  workingHours: WorkingHoursLookup;
  transactions: TransactionRunner;
  bookingLock: AppointmentBookingLock;
  clock: ClinicClock;
}

export class CreateAppointmentUseCase {
  constructor(private readonly deps: CreateAppointmentDeps) {}

  async execute(command: CreateAppointmentCommand): Promise<AppointmentView> {
    const details: AppointmentDetails = {
      ...command,
      status: command.status ?? AppointmentStatus.Scheduled,
      reason: command.reason ?? null,
      notes: command.notes ?? null,
      cancellationReason: null,
    };
    assertValidAppointmentTimes(details);
    assertCreatableStatus(details.status);

    const { appointments, patients, employees, transactions, bookingLock } =
      this.deps;
    const now = await this.deps.clock.now();
    assertNotInPast(details, now);
    assertWithinLimits({ times: details, now });

    const isPatientExisting = await patients.checkIsExisting(details.patientId);
    if (!isPatientExisting) throw new PatientNotFoundError();

    const isEmployeeExisting = await employees.checkIsExisting(
      details.employeeId,
    );
    if (!isEmployeeExisting) throw new EmployeeNotFoundError();

    // The lock makes a concurrent booking of the same employee or patient
    // wait, so the overlap check still holds when the appointment is written.
    const created = await transactions.run(async () => {
      await bookingLock.lock({
        employeeIds: [details.employeeId],
        patientIds: [details.patientId],
      });
      await assertBookable(details, this.deps);

      return appointments.create(details);
    });
    const [view] = await toViews([created], patients);

    return view;
  }
}
