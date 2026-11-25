import { Inject, Injectable } from '@nestjs/common';
import {
  APPOINTMENT_STATISTICS,
  type AppointmentStatistics,
} from '../../../../appointments/application/ports/in/appointment-statistics';
import {
  AppointmentStatisticsLookup,
  AppointmentTotals,
} from '../../../application/ports/out/appointment-statistics-lookup';
import { ReportPeriod } from '../../../domain/value-objects/report-period';

@Injectable()
export class AppointmentsModuleAppointmentStatisticsLookup
  implements AppointmentStatisticsLookup
{
  constructor(
    @Inject(APPOINTMENT_STATISTICS)
    private readonly statistics: AppointmentStatistics,
  ) {}

  async totalsIn(period: ReportPeriod): Promise<AppointmentTotals> {
    const result = await this.statistics.execute(period);

    return {
      byDayAndStatus: result.byDayAndStatus,
      bookedMinutesByEmployee: result.bookedMinutesByEmployee,
      byWeekdayAndHour: result.byWeekdayAndHour,
    };
  }
}
