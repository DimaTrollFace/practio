import { WorkingSlotNotFoundError } from '../../domain/errors/working-slot-not-found.error';
import {
  WorkingSlotKey,
  WorkingSlotRepository,
} from '../ports/out/working-slot.repository';

export class DeleteWorkingSlotUseCase {
  constructor(private readonly slots: WorkingSlotRepository) {}

  async execute(key: WorkingSlotKey): Promise<void> {
    const isDeleted = await this.slots.delete(key);
    if (!isDeleted) throw new WorkingSlotNotFoundError();
  }
}
