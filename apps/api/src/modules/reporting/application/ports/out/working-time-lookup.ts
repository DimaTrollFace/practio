import { ReportPeriod } from '../../../domain/value-objects/report-period';
import { EmployeeMinutes } from './appointment-statistics-lookup';

export const WORKING_TIME_LOOKUP = Symbol('WORKING_TIME_LOOKUP');

export interface WorkingTimeLookup {
  /** Scheduled working minutes per employee; those who don't work are left out. */
  minutesByEmployee(period: ReportPeriod): Promise<EmployeeMinutes[]>;
}
