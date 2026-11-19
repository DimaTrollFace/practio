import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotRepository } from '../../adapters/out/persistence/in-memory-working-slot.repository';
import { buildWorkingSlot } from '../../domain/entities/working-slot.fixture';
import { WorkingSlotNotFoundError } from '../../domain/errors/working-slot-not-found.error';
import { DeleteWorkingSlotUseCase } from './delete-working-slot.use-case';

describe('DeleteWorkingSlotUseCase', () => {
  it('removes the slot', async () => {
    const slots = new InMemoryWorkingSlotRepository([buildWorkingSlot()]);

    await new DeleteWorkingSlotUseCase(slots).execute({
      employeeId: 'employee-1',
      slotId: 'slot-1',
    });

    expect(slots.all()).toEqual([]);
  });

  it("rejects a missing slot or another employee's slot", async () => {
    const slots = new InMemoryWorkingSlotRepository([buildWorkingSlot()]);
    const useCase = new DeleteWorkingSlotUseCase(slots);

    await expect(
      useCase.execute({ employeeId: 'employee-1', slotId: 'missing' }),
    ).rejects.toBeInstanceOf(WorkingSlotNotFoundError);
    await expect(
      useCase.execute({ employeeId: 'employee-2', slotId: 'slot-1' }),
    ).rejects.toBeInstanceOf(WorkingSlotNotFoundError);
    expect(slots.all()).toHaveLength(1);
  });
});
