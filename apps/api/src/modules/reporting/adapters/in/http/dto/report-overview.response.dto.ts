import { ApiProperty } from '@nestjs/swagger';
import { APPOINTMENT_STATUSES, AppointmentStatus } from '@practio/appointments';
import { DayOfWeek } from '@practio/dates';
import type { WeekdayHourCount } from '../../../../application/ports/out/appointment-statistics-lookup';
import type { DailyCount } from '../../../../application/ports/out/patient-statistics-lookup';
import type {
  DailyStatusCounts,
  EmployeeLoad,
  ReportOverview,
} from '../../../../application/use-cases/get-report-overview.use-case';
import type { ReportKpis } from '../../../../domain/value-objects/report-kpis';
import type { ReportPeriod } from '../../../../domain/value-objects/report-period';
import type { StatusCounts } from '../../../../domain/value-objects/status-counts';

export class ReportPeriodResponseDto {
  @ApiProperty({ example: '2026-11-01', description: 'Clinic calendar date.' })
  from!: string;

  @ApiProperty({ example: '2026-11-30', description: 'Clinic calendar date.' })
  to!: string;

  static from(period: ReportPeriod): ReportPeriodResponseDto {
    return { from: period.from, to: period.to };
  }
}

export class ReportKpisResponseDto {
  @ApiProperty({ description: 'Every appointment except cancelled ones.' })
  appointments!: number;

  @ApiProperty()
  completed!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'No-shows out of completed plus no-show, 0–1; null without either.',
  })
  noShowRate!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Cancelled out of every appointment, 0–1; null without any.',
  })
  cancellationRate!: number | null;

  @ApiProperty({ description: 'Patients added in the period.' })
  newPatients!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Booked minutes out of scheduled working minutes; above 1 when overbooked, null without working time.',
  })
  utilization!: number | null;

  static from(kpis: ReportKpis): ReportKpisResponseDto {
    return {
      appointments: kpis.appointments,
      completed: kpis.completed,
      noShowRate: kpis.noShowRate,
      cancellationRate: kpis.cancellationRate,
      newPatients: kpis.newPatients,
      utilization: kpis.utilization,
    };
  }
}

export class ReportKpisComparisonResponseDto {
  @ApiProperty({ type: ReportKpisResponseDto })
  current!: ReportKpisResponseDto;

  @ApiProperty({
    type: ReportKpisResponseDto,
    description: 'The same KPIs for previousPeriod.',
  })
  previous!: ReportKpisResponseDto;
}

export class StatusCountResponseDto {
  @ApiProperty({ enum: AppointmentStatus, enumName: 'AppointmentStatus' })
  status!: AppointmentStatus;

  @ApiProperty()
  count!: number;

  // Every status, in the order of APPOINTMENT_STATUSES.
  static listFrom(counts: StatusCounts): StatusCountResponseDto[] {
    return APPOINTMENT_STATUSES.map((status) => ({
      status,
      count: counts[status],
    }));
  }
}

export class DailyStatusCountsResponseDto {
  @ApiProperty({ example: '2026-11-23', description: 'Clinic calendar date.' })
  date!: string;

  @ApiProperty({
    type: [StatusCountResponseDto],
    description: 'Every status, zeros included.',
  })
  counts!: StatusCountResponseDto[];

  static from(day: DailyStatusCounts): DailyStatusCountsResponseDto {
    return {
      date: day.date,
      counts: StatusCountResponseDto.listFrom(day.counts),
    };
  }
}

export class EmployeeLoadResponseDto {
  @ApiProperty()
  employeeId!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  firstName!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  lastName!: string;

  @ApiProperty({
    description: 'Minutes of appointments that hold their time.',
  })
  bookedMinutes!: number;

  @ApiProperty({ description: 'Scheduled working minutes.' })
  workingMinutes!: number;

  static from(load: EmployeeLoad): EmployeeLoadResponseDto {
    return {
      employeeId: load.employee.id,
      firstName: load.employee.firstName,
      lastName: load.employee.lastName,
      bookedMinutes: load.bookedMinutes,
      workingMinutes: load.workingMinutes,
    };
  }
}

export class WeekdayHourCountResponseDto {
  @ApiProperty({
    enum: Object.values(DayOfWeek),
    description: 'ISO day of the week: Monday is 1, Sunday is 7.',
  })
  dayOfWeek!: DayOfWeek;

  @ApiProperty({ description: 'Clinic wall-clock hour, 0–23.' })
  hour!: number;

  @ApiProperty()
  count!: number;

  static from(cell: WeekdayHourCount): WeekdayHourCountResponseDto {
    return { dayOfWeek: cell.dayOfWeek, hour: cell.hour, count: cell.count };
  }
}

export class DailyCountResponseDto {
  @ApiProperty({ example: '2026-11-23', description: 'Clinic calendar date.' })
  date!: string;

  @ApiProperty()
  count!: number;

  static from(day: DailyCount): DailyCountResponseDto {
    return { date: day.date, count: day.count };
  }
}

export class ReportOverviewResponseDto {
  @ApiProperty({ type: ReportPeriodResponseDto })
  period!: ReportPeriodResponseDto;

  @ApiProperty({
    type: ReportPeriodResponseDto,
    description: 'As long as period, ending the day before it.',
  })
  previousPeriod!: ReportPeriodResponseDto;

  @ApiProperty({ type: ReportKpisComparisonResponseDto })
  kpis!: ReportKpisComparisonResponseDto;

  @ApiProperty({
    type: [DailyStatusCountsResponseDto],
    description: 'One per date of period, in order.',
  })
  appointmentsByDay!: DailyStatusCountsResponseDto[];

  @ApiProperty({
    type: [StatusCountResponseDto],
    description: 'Every status over the period, zeros included.',
  })
  statusTotals!: StatusCountResponseDto[];

  @ApiProperty({
    type: [EmployeeLoadResponseDto],
    description: 'Employees who worked or were booked, most booked first.',
  })
  employeeLoad!: EmployeeLoadResponseDto[];

  @ApiProperty({
    type: [WeekdayHourCountResponseDto],
    description:
      'Appointments that hold their time, by weekday and starting hour; empty cells left out.',
  })
  busiestTimes!: WeekdayHourCountResponseDto[];

  @ApiProperty({
    type: [DailyCountResponseDto],
    description: 'Patients added on each date of period, in order.',
  })
  newPatientsByDay!: DailyCountResponseDto[];

  static from(overview: ReportOverview): ReportOverviewResponseDto {
    const period = ReportPeriodResponseDto.from(overview.period);
    const previousPeriod = ReportPeriodResponseDto.from(
      overview.previousPeriod,
    );
    const kpis = {
      current: ReportKpisResponseDto.from(overview.kpis.current),
      previous: ReportKpisResponseDto.from(overview.kpis.previous),
    };
    const appointmentsByDay = overview.appointmentsByDay.map(
      DailyStatusCountsResponseDto.from,
    );
    const statusTotals = StatusCountResponseDto.listFrom(overview.statusTotals);
    const employeeLoad = overview.employeeLoad.map(
      EmployeeLoadResponseDto.from,
    );
    const busiestTimes = overview.busiestTimes.map(
      WeekdayHourCountResponseDto.from,
    );
    const newPatientsByDay = overview.newPatientsByDay.map(
      DailyCountResponseDto.from,
    );

    return {
      period,
      previousPeriod,
      kpis,
      appointmentsByDay,
      statusTotals,
      employeeLoad,
      busiestTimes,
      newPatientsByDay,
    };
  }
}
