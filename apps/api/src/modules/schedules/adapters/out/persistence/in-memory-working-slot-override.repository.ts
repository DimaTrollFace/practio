import {
  NewWorkingSlotOverride,
  WorkingSlotOverrideKey,
  WorkingSlotOverridePeriod,
  WorkingSlotOverrideRepository,
} from '../../../application/ports/out/working-slot-override.repository';
import { WorkingSlotOverride } from '../../../domain/entities/working-slot-override';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';

// For use-case tests: the same contract as the TypeORM repository, in memory.
export class InMemoryWorkingSlotOverrideRepository
  implements WorkingSlotOverrideRepository
{
  private rows: WorkingSlotOverride[];
  private sequence = 0;

  constructor(rows: readonly WorkingSlotOverride[] = []) {
    this.rows = rows.map((row) => ({ ...row }));
  }

  all(): WorkingSlotOverride[] {
    return this.rows.map((row) => ({ ...row }));
  }

  async listByEmployee({
    employeeId,
    from,
    to,
  }: WorkingSlotOverridePeriod): Promise<WorkingSlotOverride[]> {
    return this.rows
      .filter((row) => {
        const isEmployee = row.employeeId === employeeId;
        const isInPeriod = row.date >= from && row.date <= to;

        return isEmployee && isInPeriod;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
      .map((row) => ({ ...row }));
  }

  async listInPeriod({
    from,
    to,
  }: CalendarPeriod): Promise<WorkingSlotOverride[]> {
    return this.rows
      .filter((row) => row.date >= from && row.date <= to)
      .sort(
        (a, b) =>
          a.employeeId.localeCompare(b.employeeId) ||
          a.date.localeCompare(b.date) ||
          a.start - b.start,
      )
      .map((row) => ({ ...row }));
  }

  async findById({
    employeeId,
    overrideId,
  }: WorkingSlotOverrideKey): Promise<WorkingSlotOverride | null> {
    const row = this.rows.find(
      (candidate) =>
        candidate.id === overrideId && candidate.employeeId === employeeId,
    );

    return row ? { ...row } : null;
  }

  async create(override: NewWorkingSlotOverride): Promise<WorkingSlotOverride> {
    this.sequence += 1;
    const row = { ...override, id: `created-${this.sequence}` };
    this.rows.push(row);

    return { ...row };
  }

  async update(override: WorkingSlotOverride): Promise<WorkingSlotOverride> {
    this.rows = this.rows.map((row) =>
      row.id === override.id ? { ...override } : row,
    );

    return { ...override };
  }

  async delete({
    employeeId,
    overrideId,
  }: WorkingSlotOverrideKey): Promise<boolean> {
    const before = this.rows.length;
    this.rows = this.rows.filter(
      (row) => !(row.id === overrideId && row.employeeId === employeeId),
    );

    return this.rows.length < before;
  }
}
