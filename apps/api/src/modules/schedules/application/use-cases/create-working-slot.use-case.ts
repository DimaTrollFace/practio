import { TransactionRunner } from '../../../../shared/transaction-runner';
import {
  assertValidSlotTimes,
  checkIsSlotOverlapping,
  WorkingSlot,
  WorkingSlotTimes,
} from '../../domain/entities/working-slot';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { EmployeeScheduleLock } from '../ports/out/employee-schedule-lock';
import { WorkingSlotRepository } from '../ports/out/working-slot.repository';

export interface CreateWorkingSlotCommand extends WorkingSlotTimes {
  employeeId: string;
}

export class CreateWorkingSlotUseCase {
  constructor(
    private readonly employees: EmployeeLookup,
    private readonly slots: WorkingSlotRepository,
    private readonly transactions: TransactionRunner,
    private readonly scheduleLock: EmployeeScheduleLock,
  ) {}

  async execute(command: CreateWorkingSlotCommand): Promise<WorkingSlot> {
    assertValidSlotTimes(command);

    // The lock makes a concurrent change for the same employee wait, so the
    // overlap check still holds when the slot is written.
    return this.transactions.run(async () => {
      await this.scheduleLock.lock(command.employeeId);

      return this.apply(command);
    });
  }

  private async apply(command: CreateWorkingSlotCommand): Promise<WorkingSlot> {
    const isEmployeeExisting = await this.employees.checkIsExisting(
      command.employeeId,
    );
    if (!isEmployeeExisting) throw new EmployeeNotFoundError();

    const existingSlots = await this.slots.listByEmployee(command.employeeId);
    const isOverlappingExisting = existingSlots.some((slot) =>
      checkIsSlotOverlapping(slot, command),
    );
    if (isOverlappingExisting) throw new OverlappingWorkingSlotError();

    return this.slots.create({
      employeeId: command.employeeId,
      dayOfWeek: command.dayOfWeek,
      start: command.start,
      end: command.end,
    });
  }
}
