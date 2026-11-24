import {
  WorkingSlotOverride,
  WorkingSlotOverrideTimes,
} from '../../../domain/entities/working-slot-override';
import { CalendarDate } from '../../../domain/value-objects/calendar-date';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';

export const WORKING_SLOT_OVERRIDE_REPOSITORY = Symbol(
  'WORKING_SLOT_OVERRIDE_REPOSITORY',
);

export interface NewWorkingSlotOverride extends WorkingSlotOverrideTimes {
  employeeId: string;
}

export interface WorkingSlotOverrideKey {
  employeeId: string;
  overrideId: string;
}

export interface WorkingSlotOverridePeriod {
  employeeId: string;
  /** Inclusive. */
  from: CalendarDate;
  /** Inclusive. */
  to: CalendarDate;
}

export interface WorkingSlotOverrideRepository {
  /** Overrides dated within the period, ordered by date, then start. */
  listByEmployee(
    period: WorkingSlotOverridePeriod,
  ): Promise<WorkingSlotOverride[]>;
  /** All employees' overrides in the period, by employee, date, start. */
  listInPeriod(period: CalendarPeriod): Promise<WorkingSlotOverride[]>;
  /** Only finds the override when it belongs to the employee. */
  findById(key: WorkingSlotOverrideKey): Promise<WorkingSlotOverride | null>;
  create(override: NewWorkingSlotOverride): Promise<WorkingSlotOverride>;
  update(override: WorkingSlotOverride): Promise<WorkingSlotOverride>;
  /** False when the employee has no such override. */
  delete(key: WorkingSlotOverrideKey): Promise<boolean>;
}
