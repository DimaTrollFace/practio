import {
  Appointment,
  AppointmentDetails,
} from '../../../domain/entities/appointment';
import { CalendarDate } from '../../../domain/value-objects/calendar-date';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';

export const APPOINTMENT_REPOSITORY = Symbol('APPOINTMENT_REPOSITORY');

export type NewAppointment = AppointmentDetails;

export interface BlockingAppointmentsQuery {
  date: CalendarDate;
  employeeId: string;
  patientId: string;
  /** Left out of the result, so an appointment does not clash with itself. */
  excludeId?: string;
}

export interface AppointmentRepository {
  /** Every appointment dated within the period, by date, then start. */
  listInPeriod(period: CalendarPeriod): Promise<Appointment[]>;
  /**
   * Appointments on the date with the employee or for the patient whose
   * status holds their time (see BLOCKING_STATUSES), by start.
   */
  listBlockingOn(query: BlockingAppointmentsQuery): Promise<Appointment[]>;
  findById(id: string): Promise<Appointment | null>;
  create(appointment: NewAppointment): Promise<Appointment>;
  update(appointment: Appointment): Promise<Appointment>;
  /** False when no appointment has this id. */
  delete(id: string): Promise<boolean>;
}
