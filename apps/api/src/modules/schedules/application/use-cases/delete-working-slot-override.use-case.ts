import { WorkingSlotOverrideNotFoundError } from '../../domain/errors/working-slot-override-not-found.error';
import {
  WorkingSlotOverrideKey,
  WorkingSlotOverrideRepository,
} from '../ports/out/working-slot-override.repository';

export class DeleteWorkingSlotOverrideUseCase {
  constructor(private readonly overrides: WorkingSlotOverrideRepository) {}

  async execute(key: WorkingSlotOverrideKey): Promise<void> {
    const isDeleted = await this.overrides.delete(key);
    if (!isDeleted) throw new WorkingSlotOverrideNotFoundError();
  }
}
