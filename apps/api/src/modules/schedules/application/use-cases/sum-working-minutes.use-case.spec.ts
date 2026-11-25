import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotOverrideRepository } from '../../adapters/out/persistence/in-memory-working-slot-override.repository';
import { InMemoryWorkingSlotRepository } from '../../adapters/out/persistence/in-memory-working-slot.repository';
import { buildWorkingSlot } from '../../domain/entities/working-slot.fixture';
import { buildWorkingSlotOverride } from '../../domain/entities/working-slot-override.fixture';
import { InvalidDateRangeError } from '../../domain/errors/invalid-date-range.error';
import { SumWorkingMinutesUseCase } from './sum-working-minutes.use-case';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

// 2026-11-23 is a Monday.
const MONDAY = '2026-11-23';
const TUESDAY = '2026-11-24';
const NEXT_MONDAY = '2026-11-30';

function createUseCase({
  slots = [],
  overrides = [],
}: {
  slots?: ReturnType<typeof buildWorkingSlot>[];
  overrides?: ReturnType<typeof buildWorkingSlotOverride>[];
} = {}) {
  return new SumWorkingMinutesUseCase(
    new InMemoryWorkingSlotRepository(slots),
    new InMemoryWorkingSlotOverrideRepository(overrides),
  );
}

describe('SumWorkingMinutesUseCase', () => {
  it('sums weekly slots over every matching date, overrides replacing a day', async () => {
    const useCase = createUseCase({
      slots: [
        buildWorkingSlot({
          id: 'ann-monday',
          employeeId: 'ann',
          dayOfWeek: 1,
          start: at(9),
          end: at(13),
        }),
        buildWorkingSlot({
          id: 'ann-tuesday',
          employeeId: 'ann',
          dayOfWeek: 2,
          start: at(9),
          end: at(17),
        }),
      ],
      overrides: [
        buildWorkingSlotOverride({
          id: 'ann-tuesday-short',
          employeeId: 'ann',
          date: TUESDAY,
          start: at(10),
          end: at(12),
        }),
      ],
    });

    const totals = await useCase.execute({ from: MONDAY, to: NEXT_MONDAY });

    // Two Mondays of 4 h and one Tuesday cut to 2 h.
    expect(totals).toEqual([{ employeeId: 'ann', minutes: at(10) }]);
  });

  it('counts an employee who only has overrides', async () => {
    const useCase = createUseCase({
      overrides: [
        buildWorkingSlotOverride({
          employeeId: 'bob',
          date: MONDAY,
          start: at(14),
          end: at(15, 30),
        }),
      ],
    });

    const totals = await useCase.execute({ from: MONDAY, to: TUESDAY });

    expect(totals).toEqual([{ employeeId: 'bob', minutes: at(1, 30) }]);
  });

  it('leaves out employees without working time in the period', async () => {
    const useCase = createUseCase({
      slots: [buildWorkingSlot({ employeeId: 'ann', dayOfWeek: 5 })],
    });

    const totals = await useCase.execute({ from: MONDAY, to: TUESDAY });

    expect(totals).toEqual([]);
  });

  it('accepts a whole year', async () => {
    const totals = await createUseCase().execute({
      from: '2028-01-01',
      to: '2028-12-31',
    });

    expect(totals).toEqual([]);
  });

  it.each([
    ['ends before it starts', TUESDAY, MONDAY],
    ['spans more than 366 days', '2026-01-01', '2027-01-02'],
  ])('rejects a period that %s', async (_label, from, to) => {
    await expect(createUseCase().execute({ from, to })).rejects.toBeInstanceOf(
      InvalidDateRangeError,
    );
  });
});
