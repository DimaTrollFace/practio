import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotRepository } from '../../adapters/out/persistence/in-memory-working-slot.repository';
import { buildWorkingSlot } from '../../domain/entities/working-slot.fixture';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { CreateWorkingSlotUseCase } from './create-working-slot.use-case';
import { FakeEmployeeLookup } from './employee-lookup.fake';
import { FakeEmployeeScheduleLock } from './employee-schedule-lock.fake';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';

const EMPLOYEE_ID = 'employee-1';
const at = (hours: number) => hours * 60;

function setup(existing = [buildWorkingSlot({ start: at(9), end: at(13) })]) {
  const slots = new InMemoryWorkingSlotRepository(existing);
  const transactions = new FakeTransactionRunner();
  let atLock: unknown;
  const lock = new FakeEmployeeScheduleLock(transactions, () => {
    atLock = structuredClone(slots.all());
  });
  const useCase = new CreateWorkingSlotUseCase(
    new FakeEmployeeLookup([EMPLOYEE_ID]),
    slots,
    transactions,
    lock,
  );

  return { slots, lock, useCase, lockedState: () => atLock };
}

describe('CreateWorkingSlotUseCase', () => {
  it('stores a slot that touches an existing one', async () => {
    const { slots, useCase } = setup();

    const created = await useCase.execute({
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 1,
      start: at(13),
      end: at(18),
    });

    expect(created).toEqual({
      id: expect.any(String),
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 1,
      start: at(13),
      end: at(18),
    });
    expect(slots.all()).toHaveLength(2);
  });

  it('allows the same hours on another day', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        dayOfWeek: 2,
        start: at(9),
        end: at(13),
      }),
    ).resolves.toMatchObject({ dayOfWeek: 2 });
  });

  it('ignores slots of other employees', async () => {
    const { useCase } = setup([
      buildWorkingSlot({ employeeId: 'employee-2', start: at(9), end: at(13) }),
    ]);

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        dayOfWeek: 1,
        start: at(9),
        end: at(13),
      }),
    ).resolves.toMatchObject({ employeeId: EMPLOYEE_ID });
  });

  it('rejects a slot that overlaps an existing one', async () => {
    const { slots, useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        dayOfWeek: 1,
        start: at(12),
        end: at(14),
      }),
    ).rejects.toBeInstanceOf(OverlappingWorkingSlotError);
    expect(slots.all()).toHaveLength(1);
  });

  it('rejects a start that is not before the end', async () => {
    const { useCase } = setup([]);

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        dayOfWeek: 1,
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
        dayOfWeek: 1,
        start: at(9),
        end: at(18),
      }),
    ).rejects.toBeInstanceOf(EmployeeNotFoundError);
  });

  it('locks the employee inside the transaction before writing', async () => {
    const { slots, lock, useCase, lockedState } = setup();
    const before = structuredClone(slots.all());

    await useCase.execute({
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 1,
      start: at(13),
      end: at(18),
    });

    expect(lock.locked).toEqual([EMPLOYEE_ID]);
    expect(lockedState()).toEqual(before);
  });
});
