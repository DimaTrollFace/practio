import { type DayOfWeek, checkIsTimeRangeOverlapping } from '@practio/dates';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { ClinicTime } from '../value-objects/clinic-time';

// When a slot repeats: every `dayOfWeek`, from `start` (included) to `end`
// (excluded), in the clinic's wall-clock time.
export interface WorkingSlotTimes {
  dayOfWeek: DayOfWeek;
  start: ClinicTime;
  end: ClinicTime;
}

// One weekly working interval of an employee. A day may have several.
export interface WorkingSlot extends WorkingSlotTimes {
  id: string;
  employeeId: string;
}

// Slots stay within one day; a night shift is two slots.
export function assertValidSlotTimes(times: WorkingSlotTimes): void {
  if (times.start >= times.end) throw new InvalidTimeRangeError();
}

// Slots that only touch (09–13 and 13–18) do not overlap.
export function checkIsSlotOverlapping(
  a: WorkingSlotTimes,
  b: WorkingSlotTimes,
): boolean {
  return a.dayOfWeek === b.dayOfWeek && checkIsTimeRangeOverlapping(a, b);
}
