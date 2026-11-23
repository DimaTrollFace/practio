import {
  Appointment,
  AppointmentDetails,
} from '../../../domain/entities/appointment';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';

export const APPOINTMENT_REPOSITORY = Symbol('APPOINTMENT_REPOSITORY');

export type NewAppointment = AppointmentDetails;

export interface AppointmentRepository {
  /** Every appointment dated within the period, by date, then start. */
  listInPeriod(period: CalendarPeriod): Promise<Appointment[]>;
  findById(id: string): Promise<Appointment | null>;
  create(appointment: NewAppointment): Promise<Appointment>;
  update(appointment: Appointment): Promise<Appointment>;
  /** False when no appointment has this id. */
  delete(id: string): Promise<boolean>;
}
