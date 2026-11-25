import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';

export const WORKING_TIME_SUMMARY = Symbol('WORKING_TIME_SUMMARY');

export interface EmployeeWorkingMinutes {
  employeeId: string;
  minutes: number;
}

// What other contexts may ask about the staff's total working time.
export interface WorkingTimeSummary {
  /**
   * Each employee's working minutes over the period, overrides applied.
   * Employees who do not work in the period are left out.
   */
  execute(period: CalendarPeriod): Promise<EmployeeWorkingMinutes[]>;
}
