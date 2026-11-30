import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { formatTime, isCalendarDate, parseTime } from '@practio/dates';
import { Between, FindOptionsWhere, In, Not } from 'typeorm';
import {
  AppointmentRepository,
  BlockingAppointmentsQuery,
  NewAppointment,
} from '../../../application/ports/out/appointment.repository';
import {
  Appointment,
  AppointmentDetails,
  BLOCKING_STATUSES,
} from '../../../domain/entities/appointment';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';
import { AppointmentOrmEntity } from './appointment.orm-entity';

@Injectable()
export class TypeOrmAppointmentRepository implements AppointmentRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get appointments() {
    return this.txHost.tx.getRepository(AppointmentOrmEntity);
  }

  async listInPeriod({ from, to }: CalendarPeriod): Promise<Appointment[]> {
    const rows = await this.appointments.find({
      where: { date: Between(from, to) },
      // The id keeps appointments that start together in a fixed order.
      order: { date: 'ASC', startTime: 'ASC', id: 'ASC' },
    });

    return rows.map(toAppointment);
  }

  async listBlockingOn({
    date,
    employeeId,
    patientId,
    excludeId,
  }: BlockingAppointmentsQuery): Promise<Appointment[]> {
    const common: FindOptionsWhere<AppointmentOrmEntity> = {
      date,
      status: In([...BLOCKING_STATUSES]),
    };
    if (excludeId) {
      common.id = Not(excludeId);
    }
    const rows = await this.appointments.find({
      where: [
        { ...common, employeeId },
        { ...common, patientId },
      ],
      order: { startTime: 'ASC', id: 'ASC' },
    });

    return rows.map(toAppointment);
  }

  async findById(id: string): Promise<Appointment | null> {
    const row = await this.appointments.findOneBy({ id });

    return row ? toAppointment(row) : null;
  }

  async findByIdForUpdate(id: string): Promise<Appointment | null> {
    // Outside a transaction the lock would be released right away and
    // protect nothing.
    if (!this.txHost.isTransactionActive()) {
      throw new Error(
        'AppointmentRepository.findByIdForUpdate must run inside a transaction',
      );
    }

    const row = await this.appointments.findOne({
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });

    return row ? toAppointment(row) : null;
  }

  async create(appointment: NewAppointment): Promise<Appointment> {
    const row = await this.appointments.save(
      this.appointments.create(toColumns(appointment)),
    );

    return toAppointment(row);
  }

  async update(appointment: Appointment): Promise<Appointment | null> {
    const result = await this.appointments.update(
      { id: appointment.id },
      toColumns(appointment),
    );

    const affected = result.affected ?? 0;
    if (affected === 0) return null;

    return appointment;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.appointments.delete({ id });

    const affected = result.affected ?? 0;

    return affected > 0;
  }
}

function toColumns(
  details: AppointmentDetails,
): Omit<AppointmentOrmEntity, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    patientId: details.patientId,
    employeeId: details.employeeId,
    date: details.date,
    startTime: formatTime(details.start),
    endTime: formatTime(details.end),
    status: details.status,
    reason: details.reason,
    notes: details.notes,
    cancellationReason: details.cancellationReason,
  };
}

function toAppointment(row: AppointmentOrmEntity): Appointment {
  if (!isCalendarDate(row.date)) {
    throw new Error(`Appointment ${row.id} has date ${row.date}`);
  }

  return {
    id: row.id,
    patientId: row.patientId,
    employeeId: row.employeeId,
    date: row.date,
    start: parseTime(row.startTime),
    end: parseTime(row.endTime),
    status: row.status,
    reason: row.reason,
    notes: row.notes,
    cancellationReason: row.cancellationReason,
  };
}
