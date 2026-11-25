import { groupBy } from 'lodash';
import { resolveWorkingDays } from '../../domain/entities/working-day';
import {
  assertValidPeriod,
  CalendarPeriod,
  datesInPeriod,
  MAX_SUMMARY_PERIOD_DAYS,
} from '../../domain/value-objects/calendar-period';
import {
  EmployeeWorkingMinutes,
  WorkingTimeSummary,
} from '../ports/in/working-time-summary';
import { WorkingSlotOverrideRepository } from '../ports/out/working-slot-override.repository';
import { WorkingSlotRepository } from '../ports/out/working-slot.repository';

// Two queries in all, whatever the number of employees or days.
export class SumWorkingMinutesUseCase implements WorkingTimeSummary {
  constructor(
    private readonly slots: WorkingSlotRepository,
    private readonly overrides: WorkingSlotOverrideRepository,
  ) {}

  async execute(period: CalendarPeriod): Promise<EmployeeWorkingMinutes[]> {
    assertValidPeriod(period, MAX_SUMMARY_PERIOD_DAYS);

    const [slots, overrides] = await Promise.all([
      this.slots.listAll(),
      this.overrides.listInPeriod(period),
    ]);
    const dates = datesInPeriod(period);
    const slotsByEmployee = groupBy(slots, 'employeeId');
    const overridesByEmployee = groupBy(overrides, 'employeeId');
    const employeeIds = new Set([
      ...Object.keys(slotsByEmployee),
      ...Object.keys(overridesByEmployee),
    ]);
    const totals: EmployeeWorkingMinutes[] = [];

    for (const employeeId of employeeIds) {
      const days = resolveWorkingDays({
        dates,
        slots: slotsByEmployee[employeeId] ?? [],
        overrides: overridesByEmployee[employeeId] ?? [],
      });
      const minutes = days
        .flatMap((day) => day.intervals)
        .reduce((sum, interval) => sum + interval.end - interval.start, 0);
      if (minutes === 0) continue;

      totals.push({ employeeId, minutes });
    }

    return totals;
  }
}
