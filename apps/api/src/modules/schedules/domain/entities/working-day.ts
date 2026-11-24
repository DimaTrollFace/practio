import { isoDayOfWeek, type TimeRange } from '@practio/dates';
import { CalendarDate } from '../value-objects/calendar-date';
import { WorkingSlot } from './working-slot';
import { WorkingSlotOverride } from './working-slot-override';

// Where a day's hours come from.
export enum WorkingDaySource {
  Weekly = 'weekly',
  Override = 'override',
}

// An employee's working hours on one date, after overrides are applied.
// No intervals means a day off.
export interface WorkingDay {
  date: CalendarDate;
  source: WorkingDaySource;
  /** Ordered by start. */
  intervals: TimeRange[];
}

export interface WorkingDaysInput {
  dates: CalendarDate[];
  /** One employee's weekly slots. */
  slots: WorkingSlot[];
  /** The same employee's overrides; dates outside `dates` are ignored. */
  overrides: WorkingSlotOverride[];
}

// A date with any override takes only its overrides; any other date takes
// the weekly slots of its day of week.
export function resolveWorkingDays({
  dates,
  slots,
  overrides,
}: WorkingDaysInput): WorkingDay[] {
  return dates.map((date) => {
    const dateOverrides = overrides.filter(
      (override) => override.date === date,
    );
    if (dateOverrides.length > 0) {
      return {
        date,
        source: WorkingDaySource.Override,
        intervals: toIntervals(dateOverrides),
      };
    }

    const dayOfWeek = isoDayOfWeek(date);

    return {
      date,
      source: WorkingDaySource.Weekly,
      intervals: toIntervals(
        slots.filter((slot) => slot.dayOfWeek === dayOfWeek),
      ),
    };
  });
}

function toIntervals(ranges: TimeRange[]): TimeRange[] {
  return ranges
    .map(({ start, end }) => ({ start, end }))
    .sort((a, b) => a.start - b.start);
}
