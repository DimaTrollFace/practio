import type { AppointmentStatus } from '@practio/appointments';
import type { DayOfWeek } from '@practio/dates';
import { CalendarDate } from '../../../domain/value-objects/calendar-date';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';

export const APPOINTMENT_STATISTICS = Symbol('APPOINTMENT_STATISTICS');

export interface DailyStatusCount {
  date: CalendarDate;
  status: AppointmentStatus;
  count: number;
}

export interface EmployeeBookedMinutes {
  employeeId: string;
  minutes: number;
}

export interface WeekdayHourCount {
  dayOfWeek: DayOfWeek;
  /** The clinic wall-clock hour an appointment starts in, 0–23. */
  hour: number;
  count: number;
}

// Totals over a period; combinations with no appointments are left out.
export interface AppointmentStatisticsResult {
  /** Every status, cancelled ones included. */
  byDayAndStatus: DailyStatusCount[];
  /** Only statuses that hold their time (see BLOCKING_STATUSES). */
  bookedMinutesByEmployee: EmployeeBookedMinutes[];
  /** Only statuses that hold their time, by when they start. */
  byWeekdayAndHour: WeekdayHourCount[];
}

// What other contexts may ask about appointments in bulk.
export interface AppointmentStatistics {
  execute(period: CalendarPeriod): Promise<AppointmentStatisticsResult>;
}
