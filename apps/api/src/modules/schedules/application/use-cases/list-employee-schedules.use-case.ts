import { groupBy } from 'lodash';
import {
  resolveWorkingDays,
  WorkingDay,
} from '../../domain/entities/working-day';
import {
  assertValidPeriod,
  CalendarPeriod,
  datesInPeriod,
} from '../../domain/value-objects/calendar-period';
import { Employee, EmployeeLookup } from '../ports/out/employee-lookup';
import { WorkingSlotOverrideRepository } from '../ports/out/working-slot-override.repository';
import { WorkingSlotRepository } from '../ports/out/working-slot.repository';

// One employee's working hours on each date of the period.
export interface EmployeeSchedule {
  employee: Employee;
  /** One per date of the period, in date order. */
  days: WorkingDay[];
}

// Every employee, unfiltered: the calendar filters on the client. Three
// queries in all, whatever the number of employees.
export class ListEmployeeSchedulesUseCase {
  constructor(
    private readonly employees: EmployeeLookup,
    private readonly slots: WorkingSlotRepository,
    private readonly overrides: WorkingSlotOverrideRepository,
  ) {}

  async execute(period: CalendarPeriod): Promise<EmployeeSchedule[]> {
    assertValidPeriod(period);

    const [employees, slots, overrides] = await Promise.all([
      this.employees.listAll(),
      this.slots.listAll(),
      this.overrides.listInPeriod(period),
    ]);
    const dates = datesInPeriod(period);
    const slotsByEmployee = groupBy(slots, 'employeeId');
    const overridesByEmployee = groupBy(overrides, 'employeeId');

    return employees.map((employee) => ({
      employee,
      days: resolveWorkingDays({
        dates,
        slots: slotsByEmployee[employee.id] ?? [],
        overrides: overridesByEmployee[employee.id] ?? [],
      }),
    }));
  }
}
