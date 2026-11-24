import {
  NewWorkingSlot,
  WorkingSlotKey,
  WorkingSlotRepository,
} from '../../../application/ports/out/working-slot.repository';
import { WorkingSlot } from '../../../domain/entities/working-slot';

// For use-case tests: the same contract as the TypeORM repository, in memory.
export class InMemoryWorkingSlotRepository implements WorkingSlotRepository {
  private rows: WorkingSlot[];
  private sequence = 0;

  constructor(rows: readonly WorkingSlot[] = []) {
    this.rows = rows.map((row) => ({ ...row }));
  }

  all(): WorkingSlot[] {
    return this.rows.map((row) => ({ ...row }));
  }

  async listByEmployee(employeeId: string): Promise<WorkingSlot[]> {
    return this.rows
      .filter((row) => row.employeeId === employeeId)
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.start - b.start)
      .map((row) => ({ ...row }));
  }

  async listAll(): Promise<WorkingSlot[]> {
    return [...this.rows]
      .sort(
        (a, b) =>
          a.employeeId.localeCompare(b.employeeId) ||
          a.dayOfWeek - b.dayOfWeek ||
          a.start - b.start,
      )
      .map((row) => ({ ...row }));
  }

  async findById({
    employeeId,
    slotId,
  }: WorkingSlotKey): Promise<WorkingSlot | null> {
    const row = this.rows.find(
      (candidate) =>
        candidate.id === slotId && candidate.employeeId === employeeId,
    );

    return row ? { ...row } : null;
  }

  async create(slot: NewWorkingSlot): Promise<WorkingSlot> {
    this.sequence += 1;
    const row = { ...slot, id: `created-${this.sequence}` };
    this.rows.push(row);

    return { ...row };
  }

  async update(slot: WorkingSlot): Promise<WorkingSlot> {
    this.rows = this.rows.map((row) =>
      row.id === slot.id ? { ...slot } : row,
    );

    return { ...slot };
  }

  async delete({ employeeId, slotId }: WorkingSlotKey): Promise<boolean> {
    const before = this.rows.length;
    this.rows = this.rows.filter(
      (row) => !(row.id === slotId && row.employeeId === employeeId),
    );

    return this.rows.length < before;
  }
}
