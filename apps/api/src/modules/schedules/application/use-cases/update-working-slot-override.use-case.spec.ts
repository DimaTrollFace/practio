import { describe, expect, it } from 'vitest';
import { InMemoryWorkingSlotOverrideRepository } from '../../adapters/out/persistence/in-memory-working-slot-override.repository';
import { buildWorkingSlotOverride } from '../../domain/entities/working-slot-override.fixture';
import { InvalidTimeRangeError } from '../../domain/errors/invalid-time-range.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { WorkingSlotOverrideNotFoundError } from '../../domain/errors/working-slot-override-not-found.error';
import { UpdateWorkingSlotOverrideUseCase } from './update-working-slot-override.use-case';
import { FakeEmployeeScheduleLock } from './employee-schedule-lock.fake';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';

const EMPLOYEE_ID = 'employee-1';
const at = (hours: number) => hours * 60;

const morning = buildWorkingSlotOverride({
  id: 'morning',
  date: '2026-11-21',
  start: at(9),
  end: at(13),
});
const afternoon = buildWorkingSlotOverride({
  id: 'afternoon',
  date: '2026-11-21',
  start: at(14),
  end: at(18),
});
const nextWeek = buildWorkingSlotOverride({
  id: 'next-week',
  date: '2026-11-28',
  start: at(9),
  end: at(13),
});

function setup() {
  const overrides = new InMemoryWorkingSlotOverrideRepository([
    morning,
    afternoon,
    nextWeek,
  ]);
  const transactions = new FakeTransactionRunner();
  let atLock: unknown;
  const lock = new FakeEmployeeScheduleLock(transactions, () => {
    atLock = structuredClone(overrides.all());
  });

  return {
    overrides,
    lock,
    useCase: new UpdateWorkingSlotOverrideUseCase(
      overrides,
      transactions,
      lock,
    ),
    lockedState: () => atLock,
  };
}

describe('UpdateWorkingSlotOverrideUseCase', () => {
  it('changes only the fields sent', async () => {
    const { overrides, useCase } = setup();

    const updated = await useCase.execute({
      employeeId: EMPLOYEE_ID,
      overrideId: 'morning',
      end: at(14),
    });

    expect(updated).toEqual({ ...morning, end: at(14) });
    expect(overrides.all()).toContainEqual({ ...morning, end: at(14) });
  });

  it('does not count the override against itself', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        overrideId: 'morning',
        start: at(8),
      }),
    ).resolves.toMatchObject({ start: at(8), end: at(13) });
  });

  it('rejects a change that overlaps another override', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        overrideId: 'morning',
        end: at(15),
      }),
    ).rejects.toBeInstanceOf(OverlappingWorkingSlotError);
  });

  it('checks overlap on the new date', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        overrideId: 'afternoon',
        date: '2026-11-28',
        start: at(12),
      }),
    ).rejects.toBeInstanceOf(OverlappingWorkingSlotError);
  });

  it('checks the merged times', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: EMPLOYEE_ID,
        overrideId: 'morning',
        start: at(13),
      }),
    ).rejects.toBeInstanceOf(InvalidTimeRangeError);
  });

  it('rejects an override of another employee as not found', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({
        employeeId: 'employee-2',
        overrideId: 'morning',
        end: at(12),
      }),
    ).rejects.toBeInstanceOf(WorkingSlotOverrideNotFoundError);
  });

  it('locks the employee inside the transaction before writing', async () => {
    const { overrides, lock, useCase, lockedState } = setup();
    const before = structuredClone(overrides.all());

    await useCase.execute({
      employeeId: EMPLOYEE_ID,
      overrideId: 'morning',
      end: at(14),
    });

    expect(lock.locked).toEqual([EMPLOYEE_ID]);
    expect(lockedState()).toEqual(before);
  });
});
