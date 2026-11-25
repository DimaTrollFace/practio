import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { AppointmentStatus } from '@practio/appointments';
import type { DayOfWeek } from '@practio/dates';
import {
  DailyStatusCount,
  EmployeeBookedMinutes,
  WeekdayHourCount,
} from '../../../application/ports/in/appointment-statistics';
import { AppointmentStatisticsRepository } from '../../../application/ports/out/appointment-statistics.repository';
import { BLOCKING_STATUSES } from '../../../domain/entities/appointment';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';
import { AppointmentOrmEntity } from './appointment.orm-entity';

// Postgres sends counts and sums as strings (bigint, numeric).
interface DailyStatusRow {
  date: string;
  status: AppointmentStatus;
  count: string;
}

interface EmployeeMinutesRow {
  employeeId: string;
  minutes: string;
}

interface WeekdayHourRow {
  dayOfWeek: string;
  hour: string;
  count: string;
}

@Injectable()
export class TypeOrmAppointmentStatisticsRepository
  implements AppointmentStatisticsRepository
{
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get appointments() {
    return this.txHost.tx.getRepository(AppointmentOrmEntity);
  }

  private inPeriod({ from, to }: CalendarPeriod) {
    return this.appointments
      .createQueryBuilder('appointment')
      .where('appointment.date BETWEEN :from AND :to', { from, to });
  }

  async countByDayAndStatus(
    period: CalendarPeriod,
  ): Promise<DailyStatusCount[]> {
    const rows = await this.inPeriod(period)
      .select("to_char(appointment.date, 'YYYY-MM-DD')", 'date')
      .addSelect('appointment.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('appointment.date')
      .addGroupBy('appointment.status')
      .orderBy('appointment.date', 'ASC')
      .addOrderBy('appointment.status', 'ASC')
      .getRawMany<DailyStatusRow>();

    return rows.map((row) => ({
      date: row.date,
      status: row.status,
      count: Number(row.count),
    }));
  }

  async sumBookedMinutesByEmployee(
    period: CalendarPeriod,
  ): Promise<EmployeeBookedMinutes[]> {
    const rows = await this.inPeriod(period)
      .andWhere('appointment.status IN (:...statuses)', {
        statuses: BLOCKING_STATUSES,
      })
      .select('appointment.employeeId', 'employeeId')
      .addSelect(
        'SUM(EXTRACT(EPOCH FROM appointment.endTime - appointment.startTime)) / 60',
        'minutes',
      )
      .groupBy('appointment.employeeId')
      .orderBy('appointment.employeeId', 'ASC')
      .getRawMany<EmployeeMinutesRow>();

    return rows.map((row) => ({
      employeeId: row.employeeId,
      minutes: Math.round(Number(row.minutes)),
    }));
  }

  async countByWeekdayAndHour(
    period: CalendarPeriod,
  ): Promise<WeekdayHourCount[]> {
    const dayOfWeek = 'EXTRACT(ISODOW FROM appointment.date)';
    const hour = 'EXTRACT(HOUR FROM appointment.startTime)';
    const rows = await this.inPeriod(period)
      .andWhere('appointment.status IN (:...statuses)', {
        statuses: BLOCKING_STATUSES,
      })
      .select(dayOfWeek, 'dayOfWeek')
      .addSelect(hour, 'hour')
      .addSelect('COUNT(*)', 'count')
      .groupBy(dayOfWeek)
      .addGroupBy(hour)
      .orderBy(dayOfWeek, 'ASC')
      .addOrderBy(hour, 'ASC')
      .getRawMany<WeekdayHourRow>();

    return rows.map((row) => ({
      dayOfWeek: Number(row.dayOfWeek) as DayOfWeek,
      hour: Number(row.hour),
      count: Number(row.count),
    }));
  }
}
