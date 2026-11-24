import {
  resolveWorkingDays,
  WorkingDay,
} from '../../domain/entities/working-day';
import {
  EmployeeWorkingDayQuery,
  EmployeeWorkingHours,
} from '../ports/in/employee-working-hours';
import { WorkingSlotOverrideRepository } from '../ports/out/working-slot-override.repository';
import { WorkingSlotRepository } from '../ports/out/working-slot.repository';

// An unknown employee has no slots, so the day comes back as a day off.
export class GetEmployeeWorkingDayUseCase implements EmployeeWorkingHours {
  constructor(
    private readonly slots: WorkingSlotRepository,
    private readonly overrides: WorkingSlotOverrideRepository,
  ) {}

  async execute({
    employeeId,
    date,
  }: EmployeeWorkingDayQuery): Promise<WorkingDay> {
    const [slots, overrides] = await Promise.all([
      this.slots.listByEmployee(employeeId),
      this.overrides.listByEmployee({ employeeId, from: date, to: date }),
    ]);
    const [day] = resolveWorkingDays({ dates: [date], slots, overrides });

    return day;
  }
}
