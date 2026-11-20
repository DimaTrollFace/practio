import { TransactionRunner } from '../../../../shared/transaction-runner';
import {
  assertValidOverrideTimes,
  overridesOverlap,
  WorkingSlotOverride,
  WorkingSlotOverrideTimes,
} from '../../domain/entities/working-slot-override';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { EmployeeScheduleLock } from '../ports/out/employee-schedule-lock';
import { WorkingSlotOverrideRepository } from '../ports/out/working-slot-override.repository';

export interface CreateWorkingSlotOverrideCommand
  extends WorkingSlotOverrideTimes {
  employeeId: string;
}

export class CreateWorkingSlotOverrideUseCase {
  constructor(
    private readonly employees: EmployeeLookup,
    private readonly overrides: WorkingSlotOverrideRepository,
    private readonly transactions: TransactionRunner,
    private readonly scheduleLock: EmployeeScheduleLock,
  ) {}

  async execute(
    command: CreateWorkingSlotOverrideCommand,
  ): Promise<WorkingSlotOverride> {
    assertValidOverrideTimes(command);

    // The lock makes a concurrent change for the same employee wait, so the
    // overlap check still holds when the override is written.
    return this.transactions.run(async () => {
      await this.scheduleLock.lock(command.employeeId);

      return this.apply(command);
    });
  }

  private async apply(
    command: CreateWorkingSlotOverrideCommand,
  ): Promise<WorkingSlotOverride> {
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
