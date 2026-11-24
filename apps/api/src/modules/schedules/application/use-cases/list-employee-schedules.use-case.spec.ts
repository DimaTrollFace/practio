import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotOverrideRepository } from '../../adapters/out/persistence/in-memory-working-slot-override.repository';
import { InMemoryWorkingSlotRepository } from '../../adapters/out/persistence/in-memory-working-slot.repository';
import { WorkingDaySource } from '../../domain/entities/working-day';
import { buildWorkingSlot } from '../../domain/entities/working-slot.fixture';
import { buildWorkingSlotOverride } from '../../domain/entities/working-slot-override.fixture';
import { InvalidDateRangeError } from '../../domain/errors/invalid-date-range.error';
import { buildEmployee, FakeEmployeeLookup } from './employee-lookup.fake';
import { ListEmployeeSchedulesUseCase } from './list-employee-schedules.use-case';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

// 2026-11-23 is a Monday.
const MONDAY = '2026-11-23';
const TUESDAY = '2026-11-24';

const ann = buildEmployee({ id: 'ann', firstName: 'Ann', lastName: 'Lee' });
const bob = buildEmployee({ id: 'bob', firstName: 'Bob', lastName: 'Moe' });

function createUseCase({
  slots = [],
  overrides = [],
}: {
  slots?: ReturnType<typeof buildWorkingSlot>[];
  overrides?: ReturnType<typeof buildWorkingSlotOverride>[];
} = {}) {
  return new ListEmployeeSchedulesUseCase(
    new FakeEmployeeLookup([ann, bob]),
    new InMemoryWorkingSlotRepository(slots),
    new InMemoryWorkingSlotOverrideRepository(overrides),
  );
}

describe('ListEmployeeSchedulesUseCase', () => {
  it("resolves each employee's days from their own slots and overrides", async () => {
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
          end: at(18),
        }),
        buildWorkingSlot({
          id: 'bob-monday',
          employeeId: 'bob',
          dayOfWeek: 1,
          start: at(14),
          end: at(20),
        }),
      ],
      overrides: [
        buildWorkingSlotOverride({
          id: 'ann-tuesday-override',
          employeeId: 'ann',
          date: TUESDAY,
          start: at(10),
          end: at(12),
        }),
      ],
    });

    await expect(
      useCase.execute({ from: MONDAY, to: TUESDAY }),
    ).resolves.toEqual([
      {
        employee: ann,
        days: [
          {
            date: MONDAY,
            source: WorkingDaySource.Weekly,
            intervals: [{ start: at(9), end: at(13) }],
          },
          {
            date: TUESDAY,
            source: WorkingDaySource.Override,
            intervals: [{ start: at(10), end: at(12) }],
          },
        ],
      },
      {
        employee: bob,
        days: [
          {
            date: MONDAY,
            source: WorkingDaySource.Weekly,
            intervals: [{ start: at(14), end: at(20) }],
          },
          { date: TUESDAY, source: WorkingDaySource.Weekly, intervals: [] },
        ],
      },
    ]);
  });

  it('includes employees without slots, with every date empty', async () => {
    const schedules = await createUseCase().execute({
      from: MONDAY,
      to: TUESDAY,
    });

    expect(schedules.map(({ employee }) => employee.id)).toEqual([
      'ann',
      'bob',
    ]);
    expect(schedules[0].days).toEqual([
      { date: MONDAY, source: WorkingDaySource.Weekly, intervals: [] },
      { date: TUESDAY, source: WorkingDaySource.Weekly, intervals: [] },
    ]);
  });

  it('ignores overrides dated outside the period', async () => {
    const useCase = createUseCase({
      overrides: [
        buildWorkingSlotOverride({ employeeId: 'ann', date: '2026-11-25' }),
      ],
    });

    const [annSchedule] = await useCase.execute({ from: MONDAY, to: TUESDAY });

    expect(annSchedule.days.map(({ source }) => source)).toEqual([
      WorkingDaySource.Weekly,
      WorkingDaySource.Weekly,
    ]);
  });

  it.each([
    ['ends before it starts', TUESDAY, MONDAY],
    ['spans more than 42 days', '2026-11-01', '2026-12-13'],
  ])('rejects a period that %s', async (_label, from, to) => {
    await expect(createUseCase().execute({ from, to })).rejects.toBeInstanceOf(
      InvalidDateRangeError,
    );
  });
});
