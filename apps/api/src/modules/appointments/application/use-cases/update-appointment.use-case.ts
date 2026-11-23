import {
  Appointment,
  AppointmentDetails,
  assertValidAppointmentTimes,
} from '../../domain/entities/appointment';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { PatientNotFoundError } from '../../domain/errors/patient-not-found.error';
import { AppointmentView, toViews } from '../appointment-view';
import { AppointmentRepository } from '../ports/out/appointment.repository';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { PatientLookup } from '../ports/out/patient-lookup';

// Fields left out keep their current value; null clears an optional detail.
export interface UpdateAppointmentCommand extends Partial<AppointmentDetails> {
  id: string;
}

// TODO: check overlaps, working hours and status transitions once those rules
// are agreed.
export class UpdateAppointmentUseCase {
  constructor(
    private readonly appointments: AppointmentRepository,
    private readonly patients: PatientLookup,
    private readonly employees: EmployeeLookup,
  ) {}

  async execute(command: UpdateAppointmentCommand): Promise<AppointmentView> {
    const { id, ...changes } = command;
    const current = await this.appointments.findById(id);
    if (!current) throw new AppointmentNotFoundError();

    const given = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    ) as Partial<AppointmentDetails>;
    const updated: Appointment = { ...current, ...given };
    assertValidAppointmentTimes(updated);

    if (
      updated.patientId !== current.patientId &&
      !(await this.patients.exists(updated.patientId))
    ) {
      throw new PatientNotFoundError();
    }
    if (
      updated.employeeId !== current.employeeId &&
      !(await this.employees.exists(updated.employeeId))
    ) {
      throw new EmployeeNotFoundError();
    }

    const saved = await this.appointments.update(updated);
    const [view] = await toViews([saved], this.patients);

    return view;
  }
}
