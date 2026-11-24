import { type TimeRange } from '@practio/dates';
import {
  WorkingHoursLookup,
  WorkingHoursQuery,
} from '../ports/out/working-hours-lookup';

// The same hours on every date for every employee, unless a date is set.
export class FakeWorkingHoursLookup implements WorkingHoursLookup {
  private readonly byDay = new Map<string, TimeRange[]>();

  constructor(private readonly everyDay: readonly TimeRange[] = []) {}

  set({ employeeId, date }: WorkingHoursQuery, intervals: TimeRange[]): this {
    this.byDay.set(`${employeeId}|${date}`, intervals);

    return this;
  }

  async intervalsOn({
    employeeId,
    date,
  }: WorkingHoursQuery): Promise<TimeRange[]> {
    return [...(this.byDay.get(`${employeeId}|${date}`) ?? this.everyDay)];
  }
}
