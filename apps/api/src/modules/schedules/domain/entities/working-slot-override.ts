import { checkIsTimeRangeOverlapping } from '@practio/dates';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { CalendarDate } from '../value-objects/calendar-date';
import { ClinicTime } from '../value-objects/clinic-time';

// When an override applies: on `date`, from `start` (included) to `end`
// (excluded), in the clinic's wall-clock time.
export interface WorkingSlotOverrideTimes {
  date: CalendarDate;
  start: ClinicTime;
  end: ClinicTime;
}

// A working interval of an employee on one date. A date may have several.
// When a date has any override, the weekly slots of its day of week do not
// apply on that date: the overrides are the employee's hours for the day.
export interface WorkingSlotOverride extends WorkingSlotOverrideTimes {
  id: string;
  employeeId: string;
}

// Overrides stay within one day; a night shift is two overrides.
export function assertValidOverrideTimes(
  times: WorkingSlotOverrideTimes,
): void {
  if (times.start >= times.end) throw new InvalidTimeRangeError();
}

// Overrides that only touch (09–13 and 13–18) do not overlap.
export function checkIsOverrideOverlapping(
  a: WorkingSlotOverrideTimes,
  b: WorkingSlotOverrideTimes,
): boolean {
  return a.date === b.date && checkIsTimeRangeOverlapping(a, b);
}
