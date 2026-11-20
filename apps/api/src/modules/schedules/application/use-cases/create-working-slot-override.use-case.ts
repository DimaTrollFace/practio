import {
  assertValidOverrideTimes,
  overridesOverlap,
  WorkingSlotOverride,
  WorkingSlotOverrideTimes,
} from '../../domain/entities/working-slot-override';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { WorkingSlotOverrideRepository } from '../ports/out/working-slot-override.repository';

export interface CreateWorkingSlotOverrideCommand
  extends WorkingSlotOverrideTimes {
  employeeId: string;
}

export class CreateWorkingSlotOverrideUseCase {
  constructor(
    private readonly employees: EmployeeLookup,
    private readonly overrides: WorkingSlotOverrideRepository,
  ) {}

  async execute(
    command: CreateWorkingSlotOverrideCommand,
  ): Promise<WorkingSlotOverride> {
    assertValidOverrideTimes(command);

    const employeeExists = await this.employees.exists(command.employeeId);
    if (!employeeExists) throw new EmployeeNotFoundError();

    const sameDate = await this.overrides.listByEmployee({
      employeeId: command.employeeId,
      from: command.date,
      to: command.date,
    });
    const overlapsExisting = sameDate.some((override) =>
      overridesOverlap(override, command),
    );
    if (overlapsExisting) throw new OverlappingWorkingSlotError();

    return this.overrides.create({
      employeeId: command.employeeId,
      date: command.date,
      start: command.start,
      end: command.end,
    });
  }
}
