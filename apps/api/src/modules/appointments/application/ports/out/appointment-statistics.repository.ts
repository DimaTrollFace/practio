import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';
import {
  DailyStatusCount,
  EmployeeBookedMinutes,
  WeekdayHourCount,
} from '../in/appointment-statistics';

export const APPOINTMENT_STATISTICS_REPOSITORY = Symbol(
  'APPOINTMENT_STATISTICS_REPOSITORY',
);

// Totals computed where the rows are, so a year never loads every row.
export interface AppointmentStatisticsRepository {
  countByDayAndStatus(period: CalendarPeriod): Promise<DailyStatusCount[]>;
  sumBookedMinutesByEmployee(
    period: CalendarPeriod,
  ): Promise<EmployeeBookedMinutes[]>;
  countByWeekdayAndHour(period: CalendarPeriod): Promise<WeekdayHourCount[]>;
}
