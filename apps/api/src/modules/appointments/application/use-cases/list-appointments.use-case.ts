import {
  assertValidPeriod,
  CalendarPeriod,
} from '../../domain/value-objects/calendar-period';
import { AppointmentView, toViews } from '../appointment-view';
import { AppointmentRepository } from '../ports/out/appointment.repository';
import { PatientLookup } from '../ports/out/patient-lookup';

// Everything in the period, unfiltered: the calendar filters on the client.
export class ListAppointmentsUseCase {
  constructor(
    private readonly appointments: AppointmentRepository,
    private readonly patients: PatientLookup,
  ) {}

  async execute(period: CalendarPeriod): Promise<AppointmentView[]> {
    assertValidPeriod(period);

    const appointments = await this.appointments.listInPeriod(period);

    return toViews(appointments, this.patients);
  }
}
