import { WorkingSlotOverride } from '../../domain/entities/working-slot-override';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import {
  WorkingSlotOverridePeriod,
  WorkingSlotOverrideRepository,
} from '../ports/out/working-slot-override.repository';

export class ListWorkingSlotOverridesUseCase {
  constructor(
    private readonly employees: EmployeeLookup,
    private readonly overrides: WorkingSlotOverrideRepository,
  ) {}

  async execute(
    period: WorkingSlotOverridePeriod,
  ): Promise<WorkingSlotOverride[]> {
    // `YYYY-MM-DD` strings compare in calendar order.
    if (period.from > period.to) throw new InvalidTimeRangeError();

    const employeeExists = await this.employees.exists(period.employeeId);
    if (!employeeExists) throw new EmployeeNotFoundError();

    return this.overrides.listByEmployee(period);
  }
}
