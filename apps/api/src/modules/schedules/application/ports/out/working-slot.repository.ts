import {
  WorkingSlot,
  WorkingSlotTimes,
} from '../../../domain/entities/working-slot';

export const WORKING_SLOT_REPOSITORY = Symbol('WORKING_SLOT_REPOSITORY');

export interface NewWorkingSlot extends WorkingSlotTimes {
  employeeId: string;
}

export interface WorkingSlotKey {
  employeeId: string;
  slotId: string;
}

export interface WorkingSlotRepository {
  /** Ordered by day of week, then start. */
  listByEmployee(employeeId: string): Promise<WorkingSlot[]>;
  /** Every employee's slots, by employee, day of week, then start. */
  listAll(): Promise<WorkingSlot[]>;
  /** Only finds the slot when it belongs to the employee. */
  findById(key: WorkingSlotKey): Promise<WorkingSlot | null>;
  create(slot: NewWorkingSlot): Promise<WorkingSlot>;
  update(slot: WorkingSlot): Promise<WorkingSlot>;
  /** False when the employee has no such slot. */
  delete(key: WorkingSlotKey): Promise<boolean>;
}
