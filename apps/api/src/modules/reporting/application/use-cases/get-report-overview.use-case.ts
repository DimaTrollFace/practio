import { sumBy } from 'lodash';
import {
  computeReportKpis,
  ReportKpis,
} from '../../domain/value-objects/report-kpis';
import {
  assertValidReportPeriod,
  datesInReportPeriod,
  previousReportPeriod,
  ReportPeriod,
} from '../../domain/value-objects/report-period';
import {
  createStatusCounts,
  StatusCounts,
  sumStatusCounts,
} from '../../domain/value-objects/status-counts';
import {
  AppointmentStatisticsLookup,
  AppointmentTotals,
  DailyStatusCount,
  EmployeeMinutes,
  WeekdayHourCount,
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

export interface DailyStatusCounts {
  date: string;
  counts: StatusCounts;
}

export interface EmployeeLoad {
  employee: ReportEmployee;
  bookedMinutes: number;
  workingMinutes: number;
}

export interface ReportOverview {
  period: ReportPeriod;
  /** As long as `period`, ending the day before it. */
  previousPeriod: ReportPeriod;
  kpis: { current: ReportKpis; previous: ReportKpis };
  /** One per date of the period, in order. */
  appointmentsByDay: DailyStatusCounts[];
  statusTotals: StatusCounts;
  /** Employees who worked or were booked, most booked first. */
  employeeLoad: EmployeeLoad[];
  /** Only weekday and hour pairs with appointments. */
  busiestTimes: WeekdayHourCount[];
  /** One per date of the period, in order. */
  newPatientsByDay: DailyCount[];
}

export interface ReportOverviewDependencies {
  appointments: AppointmentStatisticsLookup;
  patients: PatientStatisticsLookup;
  workingTime: WorkingTimeLookup;
  employees: EmployeeDirectory;
}

// Everything the dashboard shows for a period, and the period before it to
// compare with. Read only, so no transaction.
export class GetReportOverviewUseCase {
  constructor(private readonly deps: ReportOverviewDependencies) {}

  async execute(period: ReportPeriod): Promise<ReportOverview> {
    assertValidReportPeriod(period);

    const previousPeriod = previousReportPeriod(period);
    const { appointments, patients, workingTime, employees } = this.deps;
    const [
      currentAppointments,
      previousAppointments,
      currentPatients,
      previousPatients,
      currentWorking,
      previousWorking,
      staff,
    ] = await Promise.all([
      appointments.totalsIn(period),
      appointments.totalsIn(previousPeriod),
      patients.countCreatedByDay(period),
      patients.countCreatedByDay(previousPeriod),
      workingTime.minutesByEmployee(period),
      workingTime.minutesByEmployee(previousPeriod),
      employees.listAll(),
    ]);
    const dates = datesInReportPeriod(period);
    const appointmentsByDay = toDailyStatusCounts({
      dates,
      counts: currentAppointments.byDayAndStatus,
    });
    const statusTotals = sumStatusCounts(
      appointmentsByDay.map((day) => day.counts),
    );
    const current = toKpis({
      appointments: currentAppointments,
      patients: currentPatients,
      working: currentWorking,
    });
    const previous = toKpis({
      appointments: previousAppointments,
      patients: previousPatients,
      working: previousWorking,
    });
    const employeeLoad = toEmployeeLoad({
      staff,
      booked: currentAppointments.bookedMinutesByEmployee,
      working: currentWorking,
    });
    const newPatientsByDay = toDailyCounts({ dates, counts: currentPatients });

    return {
      period,
      previousPeriod,
      kpis: { current, previous },
      appointmentsByDay,
      statusTotals,
      employeeLoad,
      busiestTimes: currentAppointments.byWeekdayAndHour,
      newPatientsByDay,
    };
  }
}

function toDailyStatusCounts({
  dates,
  counts,
}: {
  dates: string[];
  counts: DailyStatusCount[];
}): DailyStatusCounts[] {
  const byDate = new Map(
    dates.map((date) => [date, createStatusCounts()] as const),
  );
  for (const { date, status, count } of counts) {
    const day = byDate.get(date);
    if (!day) continue;

    day[status] += count;
  }

  return dates.map((date) => ({
    date,
    counts: byDate.get(date) ?? createStatusCounts(),
  }));
}

function toDailyCounts({
  dates,
  counts,
}: {
  dates: string[];
  counts: DailyCount[];
}): DailyCount[] {
  const byDate = new Map(counts.map(({ date, count }) => [date, count]));

  return dates.map((date) => ({ date, count: byDate.get(date) ?? 0 }));
}

function toKpis({
  appointments,
  patients,
  working,
}: {
  appointments: AppointmentTotals;
  patients: DailyCount[];
  working: EmployeeMinutes[];
}): ReportKpis {
  const statusCounts = createStatusCounts();
  for (const { status, count } of appointments.byDayAndStatus) {
    statusCounts[status] += count;
  }
  const newPatients = sumBy(patients, 'count');
  const bookedMinutes = sumBy(appointments.bookedMinutesByEmployee, 'minutes');
  const workingMinutes = sumBy(working, 'minutes');

  return computeReportKpis({
    statusCounts,
    newPatients,
    bookedMinutes,
    workingMinutes,
  });
}

// Minutes of someone no longer on the staff are left out: they have no name.
function toEmployeeLoad({
  staff,
  booked,
  working,
}: {
  staff: ReportEmployee[];
  booked: EmployeeMinutes[];
  working: EmployeeMinutes[];
}): EmployeeLoad[] {
  const bookedById = new Map(
    booked.map(({ employeeId, minutes }) => [employeeId, minutes]),
  );
  const workingById = new Map(
    working.map(({ employeeId, minutes }) => [employeeId, minutes]),
  );
  const load: EmployeeLoad[] = [];
  for (const employee of staff) {
    const bookedMinutes = bookedById.get(employee.id) ?? 0;
    const workingMinutes = workingById.get(employee.id) ?? 0;
    const isIdle = bookedMinutes === 0 && workingMinutes === 0;
    if (isIdle) continue;

    load.push({ employee, bookedMinutes, workingMinutes });
  }

  // Stable sort: equal loads keep the directory's name order.
  return load.sort((a, b) => b.bookedMinutes - a.bookedMinutes);
}
