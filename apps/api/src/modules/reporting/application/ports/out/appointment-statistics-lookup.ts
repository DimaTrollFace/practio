import type { AppointmentStatus } from '@practio/appointments';
import type { DayOfWeek } from '@practio/dates';
import { ReportPeriod } from '../../../domain/value-objects/report-period';

export const APPOINTMENT_STATISTICS_LOOKUP = Symbol(
  'APPOINTMENT_STATISTICS_LOOKUP',
);

export interface DailyStatusCount {
  date: string;
  status: AppointmentStatus;
  count: number;
}

export interface EmployeeMinutes {
  employeeId: string;
  minutes: number;
}

export interface WeekdayHourCount {
  dayOfWeek: DayOfWeek;
  /** The clinic wall-clock hour appointments start in, 0–23. */
  hour: number;
  count: number;
}

// Combinations without appointments are left out.
export interface AppointmentTotals {
  /** Every status, cancelled ones included. */
  byDayAndStatus: DailyStatusCount[];
  /** Appointments that hold their time: not cancelled, not no-show. */
  bookedMinutesByEmployee: EmployeeMinutes[];
  /** Appointments that hold their time, by when they start. */
  byWeekdayAndHour: WeekdayHourCount[];
}

export interface AppointmentStatisticsLookup {
  totalsIn(period: ReportPeriod): Promise<AppointmentTotals>;
}
