import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotOverrideRepository } from '../../adapters/out/persistence/in-memory-working-slot-override.repository';
import { buildWorkingSlotOverride } from '../../domain/entities/working-slot-override.fixture';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { ListWorkingSlotOverridesUseCase } from './list-working-slot-overrides.use-case';

const EMPLOYEE_ID = 'employee-1';

describe('ListWorkingSlotOverridesUseCase', () => {
  it("returns the employee's overrides within the period, both ends included", async () => {
    const first = buildWorkingSlotOverride({ id: 'first', date: '2026-11-01' });
    const last = buildWorkingSlotOverride({ id: 'last', date: '2026-11-30' });
    const before = buildWorkingSlotOverride({
      id: 'before',
      date: '2026-10-31',
    });
    const after = buildWorkingSlotOverride({ id: 'after', date: '2026-12-01' });
    const other = buildWorkingSlotOverride({
      id: 'other',
      employeeId: 'employee-2',
      date: '2026-11-15',
    });
    const useCase = new ListWorkingSlotOverridesUseCase(
      new FakeEmployeeLookup([EMPLOYEE_ID, 'employee-2']),
      new InMemoryWorkingSlotOverrideRepository([
        last,
        before,
        after,
        other,
        first,
      ]),
    );

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        from: '2026-11-01',
        to: '2026-11-30',
      }),
    ).resolves.toEqual([first, last]);
  });

  it('rejects a period that ends before it starts', async () => {
    const useCase = new ListWorkingSlotOverridesUseCase(
      new FakeEmployeeLookup([EMPLOYEE_ID]),
      new InMemoryWorkingSlotOverrideRepository(),
    );

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        from: '2026-11-02',
        to: '2026-11-01',
      }),
    ).rejects.toBeInstanceOf(InvalidTimeRangeError);
  });

  it('rejects an unknown employee', async () => {
    const useCase = new ListWorkingSlotOverridesUseCase(
      new FakeEmployeeLookup([]),
      new InMemoryWorkingSlotOverrideRepository(),
    );

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        from: '2026-11-01',
        to: '2026-11-30',
      }),
    ).rejects.toBeInstanceOf(EmployeeNotFoundError);
  });
});
