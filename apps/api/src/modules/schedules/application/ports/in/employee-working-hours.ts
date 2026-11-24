import { WorkingDay } from '../../../domain/entities/working-day';
import { CalendarDate } from '../../../domain/value-objects/calendar-date';

export const EMPLOYEE_WORKING_HOURS = Symbol('EMPLOYEE_WORKING_HOURS');

export interface EmployeeWorkingDayQuery {
  employeeId: string;
  date: CalendarDate;
}

// What other contexts may ask about an employee's hours.
export interface EmployeeWorkingHours {
  /** The employee's hours on the date, after overrides; none is a day off. */
  execute(query: EmployeeWorkingDayQuery): Promise<WorkingDay>;
}
