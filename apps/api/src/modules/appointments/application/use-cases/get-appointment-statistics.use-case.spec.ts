import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { InvalidDateRangeError } from '../../domain/errors/invalid-date-range.error';
import { CalendarPeriod } from '../../domain/value-objects/calendar-period';
import { AppointmentStatisticsRepository } from '../ports/out/appointment-statistics.repository';
import { GetAppointmentStatisticsUseCase } from './get-appointment-statistics.use-case';

class FakeAppointmentStatisticsRepository
  implements AppointmentStatisticsRepository
{
  readonly periods: CalendarPeriod[] = [];

  async countByDayAndStatus(period: CalendarPeriod) {
    this.periods.push(period);

    return [
      { date: period.from, status: AppointmentStatus.Completed, count: 2 },
    ];
  }

  async sumBookedMinutesByEmployee() {
    return [{ employeeId: 'ann', minutes: 90 }];
  }

  async countByWeekdayAndHour() {
    return [{ dayOfWeek: 1 as const, hour: 9, count: 3 }];
  }
}

describe('GetAppointmentStatisticsUseCase', () => {
  it('returns the three totals for the period', async () => {
    const repository = new FakeAppointmentStatisticsRepository();
    const useCase = new GetAppointmentStatisticsUseCase(repository);
    const period = { from: '2026-11-23', to: '2026-11-29' };

    await expect(useCase.execute(period)).resolves.toEqual({
      byDayAndStatus: [
        { date: '2026-11-23', status: AppointmentStatus.Completed, count: 2 },
      ],
      bookedMinutesByEmployee: [{ employeeId: 'ann', minutes: 90 }],
      byWeekdayAndHour: [{ dayOfWeek: 1, hour: 9, count: 3 }],
    });
    expect(repository.periods).toEqual([period]);
  });

  it.each([
    ['ends before it starts', '2026-11-24', '2026-11-23'],
    ['spans more than 366 days', '2026-01-01', '2027-01-02'],
  ])('rejects a period that %s', async (_label, from, to) => {
    const useCase = new GetAppointmentStatisticsUseCase(
      new FakeAppointmentStatisticsRepository(),
    );

    await expect(useCase.execute({ from, to })).rejects.toBeInstanceOf(
      InvalidDateRangeError,
    );
  });
});
