import { TransactionRunner } from '../../../../shared/transaction-runner';
import {
  assertValidSlotTimes,
  checkIsSlotOverlapping,
  WorkingSlot,
  WorkingSlotTimes,
} from '../../domain/entities/working-slot';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { WorkingSlotNotFoundError } from '../../domain/errors/working-slot-not-found.error';
import { EmployeeScheduleLock } from '../ports/out/employee-schedule-lock';
import {
  WorkingSlotKey,
  WorkingSlotRepository,
} from '../ports/out/working-slot.repository';

// Fields left out keep their current value.
export interface UpdateWorkingSlotCommand
  extends WorkingSlotKey,
    Partial<WorkingSlotTimes> {}

export class UpdateWorkingSlotUseCase {
  constructor(
    private readonly slots: WorkingSlotRepository,
    private readonly transactions: TransactionRunner,
    private readonly scheduleLock: EmployeeScheduleLock,
  ) {}

  // The lock makes a concurrent change for the same employee wait, so the
  // overlap check still holds when the slot is written.
  execute(command: UpdateWorkingSlotCommand): Promise<WorkingSlot> {
    return this.transactions.run(async () => {
      await this.scheduleLock.lock(command.employeeId);

      return this.apply(command);
    });
  }

  private async apply(command: UpdateWorkingSlotCommand): Promise<WorkingSlot> {
    const current = await this.slots.findById({
      employeeId: command.employeeId,
      slotId: command.slotId,
    });
    if (!current) throw new WorkingSlotNotFoundError();

    const updated: WorkingSlot = {
      ...current,
      dayOfWeek: command.dayOfWeek ?? current.dayOfWeek,
      start: command.start ?? current.start,
      end: command.end ?? current.end,
    };
    assertValidSlotTimes(updated);

    const employeeSlots = await this.slots.listByEmployee(current.employeeId);
    const otherSlots = employeeSlots.filter((slot) => slot.id !== current.id);
    const isOverlappingOther = otherSlots.some((slot) =>
      checkIsSlotOverlapping(slot, updated),
    );
    if (isOverlappingOther) throw new OverlappingWorkingSlotError();

    return this.slots.update(updated);
  }
}
