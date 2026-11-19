import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotRepository } from '../../adapters/out/persistence/in-memory-working-slot.repository';
import { buildWorkingSlot } from '../../domain/entities/working-slot.fixture';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { ListWorkingSlotsUseCase } from './list-working-slots.use-case';

describe('ListWorkingSlotsUseCase', () => {
  it("returns only the employee's slots", async () => {
    const own = buildWorkingSlot({ id: 'own', employeeId: 'employee-1' });
    const other = buildWorkingSlot({ id: 'other', employeeId: 'employee-2' });
    const useCase = new ListWorkingSlotsUseCase(
      new FakeEmployeeLookup(['employee-1', 'employee-2']),
      new InMemoryWorkingSlotRepository([own, other]),
    );

    await expect(useCase.execute('employee-1')).resolves.toEqual([own]);
  });

  it('rejects an unknown employee', async () => {
    const useCase = new ListWorkingSlotsUseCase(
      new FakeEmployeeLookup([]),
      new InMemoryWorkingSlotRepository(),
    );

    await expect(useCase.execute('employee-1')).rejects.toBeInstanceOf(
      EmployeeNotFoundError,
    );
  });
});
