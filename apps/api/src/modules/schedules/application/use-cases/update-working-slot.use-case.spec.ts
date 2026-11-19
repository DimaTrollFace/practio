import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotRepository } from '../../adapters/out/persistence/in-memory-working-slot.repository';
import { buildWorkingSlot } from '../../domain/entities/working-slot.fixture';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { WorkingSlotNotFoundError } from '../../domain/errors/working-slot-not-found.error';
import { UpdateWorkingSlotUseCase } from './update-working-slot.use-case';

const EMPLOYEE_ID = 'employee-1';
const at = (hours: number) => hours * 60;

const morning = buildWorkingSlot({ id: 'morning', start: at(9), end: at(13) });
const afternoon = buildWorkingSlot({
  id: 'afternoon',
  start: at(14),
  end: at(18),
});

function setup() {
  const slots = new InMemoryWorkingSlotRepository([morning, afternoon]);

  return { slots, useCase: new UpdateWorkingSlotUseCase(slots) };
}

describe('UpdateWorkingSlotUseCase', () => {
  it('changes only the fields sent', async () => {
    const { slots, useCase } = setup();

    const updated = await useCase.execute({
      employeeId: EMPLOYEE_ID,
      slotId: 'morning',
      end: at(14),
    });

    expect(updated).toEqual({ ...morning, end: at(14) });
    expect(slots.all()).toContainEqual({ ...morning, end: at(14) });
  });

  it('does not count the slot against itself', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        slotId: 'morning',
        start: at(8),
      }),
    ).resolves.toMatchObject({ start: at(8), end: at(13) });
  });

  it('rejects a change that overlaps another slot', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        slotId: 'morning',
        end: at(15),
      }),
    ).rejects.toBeInstanceOf(OverlappingWorkingSlotError);
  });

  it('checks the merged times', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        slotId: 'morning',
        start: at(13),
      }),
    ).rejects.toBeInstanceOf(InvalidTimeRangeError);
  });

  it('rejects a slot of another employee as not found', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: 'employee-2',
        slotId: 'morning',
        end: at(12),
      }),
    ).rejects.toBeInstanceOf(WorkingSlotNotFoundError);
  });
});
