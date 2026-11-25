import { Inject, Injectable } from '@nestjs/common';
import {
  WORKING_TIME_SUMMARY,
  type WorkingTimeSummary,
} from '../../../../schedules/application/ports/in/working-time-summary';
import { EmployeeMinutes } from '../../../application/ports/out/appointment-statistics-lookup';
import { WorkingTimeLookup } from '../../../application/ports/out/working-time-lookup';
import { ReportPeriod } from '../../../domain/value-objects/report-period';

@Injectable()
export class SchedulesModuleWorkingTimeLookup implements WorkingTimeLookup {
  constructor(
    @Inject(WORKING_TIME_SUMMARY)
    private readonly workingTime: WorkingTimeSummary,
  ) {}

  async minutesByEmployee(period: ReportPeriod): Promise<EmployeeMinutes[]> {
    return this.workingTime.execute(period);
  }
}
