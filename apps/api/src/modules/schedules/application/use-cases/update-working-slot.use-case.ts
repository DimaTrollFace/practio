import {
  assertValidSlotTimes,
  slotsOverlap,
  WorkingSlot,
  WorkingSlotTimes,
} from '../../domain/entities/working-slot';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { WorkingSlotNotFoundError } from '../../domain/errors/working-slot-not-found.error';
import {
  WorkingSlotKey,
  WorkingSlotRepository,
} from '../ports/out/working-slot.repository';

// Fields left out keep their current value.
export interface UpdateWorkingSlotCommand
  extends WorkingSlotKey,
    Partial<WorkingSlotTimes> {}

export class UpdateWorkingSlotUseCase {
  constructor(private readonly slots: WorkingSlotRepository) {}

  async execute(command: UpdateWorkingSlotCommand): Promise<WorkingSlot> {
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
    const overlapsOther = otherSlots.some((slot) =>
      slotsOverlap(slot, updated),
    );
    if (overlapsOther) throw new OverlappingWorkingSlotError();

    return this.slots.update(updated);
  }
}
