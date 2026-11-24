import { type TimeRange } from '@practio/dates';
import { CalendarDate } from '../../../domain/value-objects/calendar-date';

export const WORKING_HOURS_LOOKUP = Symbol('WORKING_HOURS_LOOKUP');

export interface WorkingHoursQuery {
  employeeId: string;
  date: CalendarDate;
}

export interface WorkingHoursLookup {
  /** The employee's working intervals on the date; none is a day off. */
  intervalsOn(query: WorkingHoursQuery): Promise<TimeRange[]>;
}
