import { Inject, Injectable } from '@nestjs/common';
import { type TimeRange } from '@practio/dates';
import {
  EMPLOYEE_WORKING_HOURS,
  type EmployeeWorkingHours,
} from '../../../../schedules/application/ports/in/employee-working-hours';
import {
  WorkingHoursLookup,
  WorkingHoursQuery,
} from '../../../application/ports/out/working-hours-lookup';

@Injectable()
export class SchedulesModuleWorkingHoursLookup implements WorkingHoursLookup {
  constructor(
    @Inject(EMPLOYEE_WORKING_HOURS)
    private readonly workingHours: EmployeeWorkingHours,
  ) {}

  async intervalsOn(query: WorkingHoursQuery): Promise<TimeRange[]> {
    const day = await this.workingHours.execute(query);

    return day.intervals;
  }
}
