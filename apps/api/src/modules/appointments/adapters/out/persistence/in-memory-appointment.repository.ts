import {
  AppointmentRepository,
  BlockingAppointmentsQuery,
  NewAppointment,
} from '../../../application/ports/out/appointment.repository';
import {
  Appointment,
  checkIsBlockingTime,
} from '../../../domain/entities/appointment';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';

// For use-case tests: the same contract as the TypeORM repository, in memory.
export class InMemoryAppointmentRepository implements AppointmentRepository {
  private rows: Appointment[];
  private sequence = 0;

  constructor(rows: readonly Appointment[] = []) {
    this.rows = rows.map((row) => ({ ...row }));
  }

  all(): Appointment[] {
    return this.rows.map((row) => ({ ...row }));
  }

  async listInPeriod({ from, to }: CalendarPeriod): Promise<Appointment[]> {
    return this.rows
      .filter((row) => row.date >= from && row.date <= to)
      .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
      .map((row) => ({ ...row }));
  }

  async listBlockingOn({
    date,
    employeeId,
    patientId,
    excludeId,
  }: BlockingAppointmentsQuery): Promise<Appointment[]> {
    return this.rows
      .filter(
        (row) =>
          row.date === date &&
          row.id !== excludeId &&
          checkIsBlockingTime(row.status) &&
          (row.employeeId === employeeId || row.patientId === patientId),
      )
      .sort((a, b) => a.start - b.start)
      .map((row) => ({ ...row }));
  }

  async findById(id: string): Promise<Appointment | null> {
    const row = this.rows.find((candidate) => candidate.id === id);

    return row ? { ...row } : null;
  }

  async create(appointment: NewAppointment): Promise<Appointment> {
    this.sequence += 1;
    const row = { ...appointment, id: `created-${this.sequence}` };
    this.rows.push(row);

    return { ...row };
  }

  async update(appointment: Appointment): Promise<Appointment> {
    this.rows = this.rows.map((row) =>
      row.id === appointment.id ? { ...appointment } : row,
    );

    return { ...appointment };
  }

  async delete(id: string): Promise<boolean> {
    const before = this.rows.length;
    this.rows = this.rows.filter((row) => row.id !== id);

    return this.rows.length < before;
  }
}
