import { getISODay, parse } from 'date-fns';
import type { WorkingSlotOverrideDto } from '../api/working-slot-overrides';

/**
 * An override placed on a weekly board. Within one week a day of the week
 * names one date, so the board can place it like a weekly slot.
 */
export type WorkingSlotOverrideSchedule = WorkingSlotOverrideDto & {
  /** ISO: Monday 1 … Sunday 7. */
  dayOfWeek: number;
};

export function toWorkingSlotOverrideSchedule(
  override: WorkingSlotOverrideDto,
): WorkingSlotOverrideSchedule {
  // The weekday of a calendar day is the same in every zone, so reading it
  // as local midnight is safe.
  const date = parse(override.date, 'yyyy-MM-dd', new Date());

  return { ...override, dayOfWeek: getISODay(date) };
}
