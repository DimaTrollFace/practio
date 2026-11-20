import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotOverrideRepository } from '../../adapters/out/persistence/in-memory-working-slot-override.repository';
import { buildWorkingSlotOverride } from '../../domain/entities/working-slot-override.fixture';
import { WorkingSlotOverrideNotFoundError } from '../../domain/errors/working-slot-override-not-found.error';
import { DeleteWorkingSlotOverrideUseCase } from './delete-working-slot-override.use-case';

describe('DeleteWorkingSlotOverrideUseCase', () => {
  it('removes the override', async () => {
    const overrides = new InMemoryWorkingSlotOverrideRepository([
      buildWorkingSlotOverride(),
    ]);

    await new DeleteWorkingSlotOverrideUseCase(overrides).execute({
      employeeId: 'employee-1',
      overrideId: 'override-1',
    });

    expect(overrides.all()).toEqual([]);
  });

  it("rejects a missing override or another employee's override", async () => {
    const overrides = new InMemoryWorkingSlotOverrideRepository([
      buildWorkingSlotOverride(),
    ]);
    const useCase = new DeleteWorkingSlotOverrideUseCase(overrides);

    await expect(
      useCase.execute({ employeeId: 'employee-1', overrideId: 'missing' }),
    ).rejects.toBeInstanceOf(WorkingSlotOverrideNotFoundError);
    await expect(
      useCase.execute({ employeeId: 'employee-2', overrideId: 'override-1' }),
    ).rejects.toBeInstanceOf(WorkingSlotOverrideNotFoundError);
    expect(overrides.all()).toHaveLength(1);
  });
});
