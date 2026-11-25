import { ReportPeriod } from '../../domain/value-objects/report-period';
import {
  AppointmentStatisticsLookup,
  AppointmentTotals,
  EmployeeMinutes,
} from '../ports/out/appointment-statistics-lookup';
import {
  EmployeeDirectory,
  ReportEmployee,
} from '../ports/out/employee-directory';
import {
  DailyCount,
  PatientStatisticsLookup,
} from '../ports/out/patient-statistics-lookup';
import { WorkingTimeLookup } from '../ports/out/working-time-lookup';

const NO_TOTALS: AppointmentTotals = {
  byDayAndStatus: [],
  bookedMinutesByEmployee: [],
  byWeekdayAndHour: [],
};

// Each fake answers by the period's first date; any other period gets nothing.
export class FakeAppointmentStatisticsLookup
  implements AppointmentStatisticsLookup
{
  constructor(
    private readonly totalsByFrom: Record<string, AppointmentTotals>,
  ) {}

  async totalsIn(period: ReportPeriod): Promise<AppointmentTotals> {
    return this.totalsByFrom[period.from] ?? NO_TOTALS;
  }
}

export class FakePatientStatisticsLookup implements PatientStatisticsLookup {
  constructor(private readonly countsByFrom: Record<string, DailyCount[]>) {}

  async countCreatedByDay(period: ReportPeriod): Promise<DailyCount[]> {
    return this.countsByFrom[period.from] ?? [];
  }
}

export class FakeWorkingTimeLookup implements WorkingTimeLookup {
  constructor(
    private readonly minutesByFrom: Record<string, EmployeeMinutes[]>,
  ) {}

  async minutesByEmployee(period: ReportPeriod): Promise<EmployeeMinutes[]> {
    return this.minutesByFrom[period.from] ?? [];
  }
}

export class FakeEmployeeDirectory implements EmployeeDirectory {
  constructor(private readonly employees: ReportEmployee[]) {}

  async listAll(): Promise<ReportEmployee[]> {
    return this.employees;
  }
}
