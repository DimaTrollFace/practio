import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotOverrideRepository } from '../../adapters/out/persistence/in-memory-working-slot-override.repository';
import { buildWorkingSlotOverride } from '../../domain/entities/working-slot-override.fixture';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { CreateWorkingSlotOverrideUseCase } from './create-working-slot-override.use-case';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { FakeEmployeeScheduleLock } from './employee-schedule-lock.fake';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';

const EMPLOYEE_ID = 'employee-1';
const DATE = '2026-11-21';
const at = (hours: number) => hours * 60;

function setup(
  existing = [
    buildWorkingSlotOverride({ date: DATE, start: at(9), end: at(13) }),
  ],
) {
  const overrides = new InMemoryWorkingSlotOverrideRepository(existing);
  const transactions = new FakeTransactionRunner();
  let atLock: unknown;
  const lock = new FakeEmployeeScheduleLock(transactions, () => {
    atLock = structuredClone(overrides.all());
  });
  const useCase = new CreateWorkingSlotOverrideUseCase(
    new FakeEmployeeLookup([EMPLOYEE_ID]),
    overrides,
    transactions,
    lock,
  );

  return { overrides, lock, useCase, lockedState: () => atLock };
}

describe('CreateWorkingSlotOverrideUseCase', () => {
  it('stores an override that touches an existing one', async () => {
    const { overrides, useCase } = setup();

    const created = await useCase.execute({
      employeeId: EMPLOYEE_ID,
      date: DATE,
      start: at(13),
      end: at(18),
    });

    expect(created).toEqual({
      id: expect.any(String),
      employeeId: EMPLOYEE_ID,
      date: DATE,
      start: at(13),
      end: at(18),
    });
    expect(overrides.all()).toHaveLength(2);
  });

  it('allows the same hours on another date', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        date: '2026-11-28',
        start: at(9),
        end: at(13),
      }),
    ).resolves.toMatchObject({ date: '2026-11-28' });
  });

  it('ignores overrides of other employees', async () => {
    const { useCase } = setup([
      buildWorkingSlotOverride({
        employeeId: 'employee-2',
        date: DATE,
        start: at(9),
        end: at(13),
      }),
    ]);

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        date: DATE,
        start: at(9),
        end: at(13),
      }),
    ).resolves.toMatchObject({ employeeId: EMPLOYEE_ID });
  });

  it('rejects an override that overlaps an existing one', async () => {
    const { overrides, useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        date: DATE,
        start: at(12),
        end: at(14),
      }),
    ).rejects.toBeInstanceOf(OverlappingWorkingSlotError);
    expect(overrides.all()).toHaveLength(1);
  });

  it('rejects a start that is not before the end', async () => {
    const { useCase } = setup([]);

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        date: DATE,
        start: at(18),
        end: at(9),
      }),
    ).rejects.toBeInstanceOf(InvalidTimeRangeError);
  });

  it('rejects an unknown employee', async () => {
    const { useCase } = setup([]);

    await expect(
      useCase.execute({
        employeeId: 'missing',
        date: DATE,
        start: at(9),
        end: at(18),
      }),
    ).rejects.toBeInstanceOf(EmployeeNotFoundError);
  });

  it('locks the employee inside the transaction before writing', async () => {
    const { overrides, lock, useCase, lockedState } = setup();
    const before = structuredClone(overrides.all());

    await useCase.execute({
      employeeId: EMPLOYEE_ID,
      date: DATE,
      start: at(13),
      end: at(18),
    });

    expect(lock.locked).toEqual([EMPLOYEE_ID]);
    expect(lockedState()).toEqual(before);
  });
});
