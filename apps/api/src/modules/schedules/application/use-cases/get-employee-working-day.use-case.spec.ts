import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotOverrideRepository } from '../../adapters/out/persistence/in-memory-working-slot-override.repository';
import { InMemoryWorkingSlotRepository } from '../../adapters/out/persistence/in-memory-working-slot.repository';
import { WorkingDaySource } from '../../domain/entities/working-day';
import { buildWorkingSlot } from '../../domain/entities/working-slot.fixture';
import { buildWorkingSlotOverride } from '../../domain/entities/working-slot-override.fixture';
import { GetEmployeeWorkingDayUseCase } from './get-employee-working-day.use-case';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

// 2026-11-23 is a Monday.
const MONDAY = '2026-11-23';

function createUseCase({
  slots = [],
  overrides = [],
}: {
  slots?: ReturnType<typeof buildWorkingSlot>[];
  overrides?: ReturnType<typeof buildWorkingSlotOverride>[];
} = {}) {
  return new GetEmployeeWorkingDayUseCase(
    new InMemoryWorkingSlotRepository(slots),
    new InMemoryWorkingSlotOverrideRepository(overrides),
  );
}

describe('GetEmployeeWorkingDayUseCase', () => {
  it("takes the weekly slots of the date's day of week", async () => {
    const useCase = createUseCase({
      slots: [
        buildWorkingSlot({ id: 'afternoon', start: at(14), end: at(18) }),
        buildWorkingSlot({ id: 'morning', start: at(9), end: at(13) }),
        buildWorkingSlot({ id: 'tuesday', dayOfWeek: 2 }),
        buildWorkingSlot({ id: 'other', employeeId: 'employee-2' }),
      ],
    });

    await expect(
      useCase.execute({ employeeId: 'employee-1', date: MONDAY }),
    ).resolves.toEqual({
      date: MONDAY,
      source: WorkingDaySource.Weekly,
      intervals: [
        { start: at(9), end: at(13) },
        { start: at(14), end: at(18) },
      ],
    });
  });

  it('takes only the overrides when the date has any', async () => {
    const useCase = createUseCase({
      slots: [buildWorkingSlot()],
      overrides: [
        buildWorkingSlotOverride({ date: MONDAY, start: at(10), end: at(12) }),
      ],
    });

    await expect(
      useCase.execute({ employeeId: 'employee-1', date: MONDAY }),
    ).resolves.toEqual({
      date: MONDAY,
      source: WorkingDaySource.Override,
      intervals: [{ start: at(10), end: at(12) }],
    });
  });

  it('returns a day off when nothing applies', async () => {
    const useCase = createUseCase();

    await expect(
      useCase.execute({ employeeId: 'employee-1', date: MONDAY }),
    ).resolves.toEqual({
      date: MONDAY,
      source: WorkingDaySource.Weekly,
      intervals: [],
    });
  });
});
