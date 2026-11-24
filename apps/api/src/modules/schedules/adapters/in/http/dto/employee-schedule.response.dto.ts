import { ApiProperty } from '@nestjs/swagger';
import { formatTime, type TimeRange } from '@practio/dates';
import { Role } from '@practio/permissions';
import type { Employee } from '../../../../application/ports/out/employee-lookup';
import type { EmployeeSchedule } from '../../../../application/use-cases/list-employee-schedules.use-case';
import {
  type WorkingDay,
  WorkingDaySource,
} from '../../../../domain/entities/working-day';

export class ScheduleEmployeeResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  firstName!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  lastName!: string;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role!: Role;

  static from(employee: Employee): ScheduleEmployeeResponseDto {
    return {
      id: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      role: employee.role,
    };
  }
}

export class WorkingIntervalResponseDto {
  @ApiProperty({ example: '09:00', description: 'Clinic wall-clock time.' })
  startTime!: string;

  @ApiProperty({ example: '13:00', description: 'Clinic wall-clock time.' })
  endTime!: string;

  static from(interval: TimeRange): WorkingIntervalResponseDto {
    return {
      startTime: formatTime(interval.start),
      endTime: formatTime(interval.end),
    };
  }
}

export class WorkingDayResponseDto {
  @ApiProperty({ example: '2026-11-23', description: 'Clinic calendar date.' })
  date!: string;

  @ApiProperty({
    enum: WorkingDaySource,
    enumName: 'WorkingDaySource',
    description:
      'override when the date has overrides, which replace the weekly slots.',
  })
  source!: WorkingDaySource;

  @ApiProperty({
    type: [WorkingIntervalResponseDto],
    description: 'By start; empty on a day off.',
  })
  intervals!: WorkingIntervalResponseDto[];

  static from(day: WorkingDay): WorkingDayResponseDto {
    return {
      date: day.date,
      source: day.source,
      intervals: day.intervals.map(WorkingIntervalResponseDto.from),
    };
  }
}

export class EmployeeScheduleResponseDto {
  @ApiProperty({ type: ScheduleEmployeeResponseDto })
  employee!: ScheduleEmployeeResponseDto;

  @ApiProperty({
    type: [WorkingDayResponseDto],
    description: 'One per date from–to, in date order.',
  })
  days!: WorkingDayResponseDto[];

  static from(schedule: EmployeeSchedule): EmployeeScheduleResponseDto {
    return {
      employee: ScheduleEmployeeResponseDto.from(schedule.employee),
      days: schedule.days.map(WorkingDayResponseDto.from),
    };
  }
}
