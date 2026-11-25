import {
  assertValidPeriod,
  CalendarPeriod,
  MAX_SUMMARY_PERIOD_DAYS,
} from '../../domain/value-objects/calendar-period';
import {
  AppointmentStatistics,
  AppointmentStatisticsResult,
} from '../ports/in/appointment-statistics';
import { AppointmentStatisticsRepository } from '../ports/out/appointment-statistics.repository';

export class GetAppointmentStatisticsUseCase implements AppointmentStatistics {
  constructor(private readonly statistics: AppointmentStatisticsRepository) {}

  async execute(period: CalendarPeriod): Promise<AppointmentStatisticsResult> {
    assertValidPeriod(period, MAX_SUMMARY_PERIOD_DAYS);

    const [byDayAndStatus, bookedMinutesByEmployee, byWeekdayAndHour] =
      await Promise.all([
        this.statistics.countByDayAndStatus(period),
        this.statistics.sumBookedMinutesByEmployee(period),
        this.statistics.countByWeekdayAndHour(period),
      ]);

    return { byDayAndStatus, bookedMinutesByEmployee, byWeekdayAndHour };
  }
}
