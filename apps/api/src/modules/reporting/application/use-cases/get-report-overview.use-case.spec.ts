import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { InvalidReportPeriodError } from '../../domain/errors/invalid-report-period.error';
import { createStatusCounts } from '../../domain/value-objects/status-counts';
import { GetReportOverviewUseCase } from './get-report-overview.use-case';
import {
  FakeAppointmentStatisticsLookup,
  FakeEmployeeDirectory,
  FakePatientStatisticsLookup,
  FakeWorkingTimeLookup,
} from './reporting-lookups.fake';

// A three-day period and the three days before it.
const PERIOD = { from: '2026-11-23', to: '2026-11-25' };
const PREVIOUS = { from: '2026-11-20', to: '2026-11-22' };

const ann = { id: 'ann', firstName: 'Ann', lastName: 'Lee' };
const bob = { id: 'bob', firstName: 'Bob', lastName: 'Moe' };
const cid = { id: 'cid', firstName: 'Cid', lastName: 'Ray' };

function createUseCase() {
  return new GetReportOverviewUseCase({
    appointments: new FakeAppointmentStatisticsLookup({
      [PERIOD.from]: {
        byDayAndStatus: [
          {
            date: '2026-11-23',
            status: AppointmentStatus.Completed,
            count: 3,
          },
          { date: '2026-11-23', status: AppointmentStatus.NoShow, count: 1 },
          {
            date: '2026-11-25',
            status: AppointmentStatus.Cancelled,
            count: 2,
          },
        ],
        bookedMinutesByEmployee: [
          { employeeId: 'ann', minutes: 60 },
          { employeeId: 'bob', minutes: 120 },
          // No longer on the staff.
          { employeeId: 'gone', minutes: 30 },
        ],
        byWeekdayAndHour: [{ dayOfWeek: 1, hour: 9, count: 4 }],
      },
      [PREVIOUS.from]: {
        byDayAndStatus: [
          {
            date: '2026-11-20',
            status: AppointmentStatus.Completed,
            count: 2,
          },
        ],
        bookedMinutesByEmployee: [{ employeeId: 'ann', minutes: 60 }],
        byWeekdayAndHour: [],
      },
    }),
    patients: new FakePatientStatisticsLookup({
      [PERIOD.from]: [{ date: '2026-11-24', count: 2 }],
      [PREVIOUS.from]: [{ date: '2026-11-21', count: 1 }],
    }),
    workingTime: new FakeWorkingTimeLookup({
      [PERIOD.from]: [
        { employeeId: 'ann', minutes: 240 },
        { employeeId: 'bob', minutes: 240 },
      ],
      [PREVIOUS.from]: [{ employeeId: 'ann', minutes: 240 }],
    }),
    employees: new FakeEmployeeDirectory([ann, bob, cid]),
  });
}

describe('GetReportOverviewUseCase', () => {
  it('compares the KPIs with the period before', async () => {
    const overview = await createUseCase().execute(PERIOD);

    expect(overview.previousPeriod).toEqual(PREVIOUS);
    expect(overview.kpis).toEqual({
      current: {
        appointments: 4,
        completed: 3,
        noShowRate: 0.25,
        cancellationRate: 2 / 6,
        newPatients: 2,
        // 60 + 120 + 30 booked of 480 working minutes.
        utilization: 210 / 480,
      },
      previous: {
        appointments: 2,
        completed: 2,
        noShowRate: 0,
        cancellationRate: 0,
        newPatients: 1,
        utilization: 0.25,
      },
    });
  });

  it('fills every date of the period, empty days included', async () => {
    const overview = await createUseCase().execute(PERIOD);

    expect(overview.appointmentsByDay).toEqual([
      {
        date: '2026-11-23',
        counts: {
          ...createStatusCounts(),
          [AppointmentStatus.Completed]: 3,
          [AppointmentStatus.NoShow]: 1,
        },
      },
      { date: '2026-11-24', counts: createStatusCounts() },
      {
        date: '2026-11-25',
        counts: {
          ...createStatusCounts(),
          [AppointmentStatus.Cancelled]: 2,
        },
      },
    ]);
    expect(overview.newPatientsByDay).toEqual([
      { date: '2026-11-23', count: 0 },
      { date: '2026-11-24', count: 2 },
      { date: '2026-11-25', count: 0 },
    ]);
    expect(overview.statusTotals).toEqual({
      ...createStatusCounts(),
      [AppointmentStatus.Completed]: 3,
      [AppointmentStatus.NoShow]: 1,
      [AppointmentStatus.Cancelled]: 2,
    });
  });

  it('lists the load of staff who worked or were booked, most booked first', async () => {
    const overview = await createUseCase().execute(PERIOD);

    expect(overview.employeeLoad).toEqual([
      { employee: bob, bookedMinutes: 120, workingMinutes: 240 },
      { employee: ann, bookedMinutes: 60, workingMinutes: 240 },
    ]);
  });

  it('passes the busiest times through', async () => {
    const overview = await createUseCase().execute(PERIOD);

    expect(overview.busiestTimes).toEqual([
      { dayOfWeek: 1, hour: 9, count: 4 },
    ]);
  });

  it('rejects a period longer than a year', async () => {
    await expect(
      createUseCase().execute({ from: '2026-01-01', to: '2027-01-02' }),
    ).rejects.toBeInstanceOf(InvalidReportPeriodError);
  });
});
