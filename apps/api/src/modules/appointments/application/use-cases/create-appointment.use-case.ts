import { AppointmentStatus } from '@practio/appointments';
import {
  AppointmentDetails,
  assertValidAppointmentTimes,
} from '../../domain/entities/appointment';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { PatientNotFoundError } from '../../domain/errors/patient-not-found.error';
import { AppointmentView, toViews } from '../appointment-view';
import { AppointmentRepository } from '../ports/out/appointment.repository';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { PatientLookup } from '../ports/out/patient-lookup';

type OptionalDetail = 'status' | 'reason' | 'notes' | 'cancellationReason';

// A new appointment is scheduled unless told otherwise; details left out are
// null.
export type CreateAppointmentCommand = Omit<
  AppointmentDetails,
  OptionalDetail
> &
  Partial<Pick<AppointmentDetails, OptionalDetail>>;

// TODO: check overlaps and working hours once those rules are agreed.
export class CreateAppointmentUseCase {
  constructor(
    private readonly appointments: AppointmentRepository,
    private readonly patients: PatientLookup,
    private readonly employees: EmployeeLookup,
  ) {}

  async execute(command: CreateAppointmentCommand): Promise<AppointmentView> {
    const details: AppointmentDetails = {
      ...command,
      status: command.status ?? AppointmentStatus.Scheduled,
      reason: command.reason ?? null,
      notes: command.notes ?? null,
      cancellationReason: command.cancellationReason ?? null,
    };
    assertValidAppointmentTimes(details);

    if (!(await this.patients.exists(details.patientId))) {
      throw new PatientNotFoundError();
    }
    if (!(await this.employees.exists(details.employeeId))) {
      throw new EmployeeNotFoundError();
    }

    const created = await this.appointments.create(details);
    const [view] = await toViews([created], this.patients);

    return view;
  }
}
