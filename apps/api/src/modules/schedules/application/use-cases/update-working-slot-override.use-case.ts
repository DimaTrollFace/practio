import {
  assertValidOverrideTimes,
  overridesOverlap,
  WorkingSlotOverride,
  WorkingSlotOverrideTimes,
} from '../../domain/entities/working-slot-override';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { WorkingSlotOverrideNotFoundError } from '../../domain/errors/working-slot-override-not-found.error';
import {
  WorkingSlotOverrideKey,
  WorkingSlotOverrideRepository,
} from '../ports/out/working-slot-override.repository';

// Fields left out keep their current value.
export interface UpdateWorkingSlotOverrideCommand
  extends WorkingSlotOverrideKey,
    Partial<WorkingSlotOverrideTimes> {}

export class UpdateWorkingSlotOverrideUseCase {
  constructor(private readonly overrides: WorkingSlotOverrideRepository) {}

  async execute(
    command: UpdateWorkingSlotOverrideCommand,
  ): Promise<WorkingSlotOverride> {
    const current = await this.overrides.findById({
      employeeId: command.employeeId,
      overrideId: command.overrideId,
    });
    if (!current) throw new WorkingSlotOverrideNotFoundError();

    const updated: WorkingSlotOverride = {
      ...current,
      date: command.date ?? current.date,
      start: command.start ?? current.start,
      end: command.end ?? current.end,
    };
    assertValidOverrideTimes(updated);

    const sameDate = await this.overrides.listByEmployee({
      employeeId: current.employeeId,
      from: updated.date,
      to: updated.date,
    });
    const overlapsOther = sameDate
      .filter((override) => override.id !== current.id)
      .some((override) => overridesOverlap(override, updated));
    if (overlapsOther) throw new OverlappingWorkingSlotError();

    return this.overrides.update(updated);
  }
}
