/** A recurring weekly slot; times are `HH:mm` or `HH:mm:ss`. */
import type { Dayjs } from '@practio/dates';

export interface WorkingSlotSchedule {
  id: string;

  /** ISO: Monday 1 … Sunday 7. */
  dayOfWeek: number;

  startTime: string;
  endTime: string;
}

/**
 * A slot placed on its column's day. `start` and `end` are the instants the
 * clinic's clocks show its times on that day.
 */
export type WorkingSlot<S extends WorkingSlotSchedule = WorkingSlotSchedule> =
  S & {
    start: Dayjs;
    end: Dayjs;
  };

/** What `BaseWorkingSlots` passes to the create container of a day. */
export interface BaseWorkingSlotsCreateProps {
  onClose: () => void;
  dayOfWeek: number;
  /** The start of the column's day on the clinic's clocks. */
  date: Dayjs;
}

/** What `BaseWorkingSlots` passes to the view container of a slot. */
export interface BaseWorkingSlotsViewProps<
  S extends WorkingSlotSchedule = WorkingSlotSchedule,
> {
  dayOfWeek: number;
  slot: WorkingSlot<S>;
  onEdit: () => void;
}

/** What `BaseWorkingSlots` passes to the edit container of a slot. */
export interface BaseWorkingSlotsEditProps<
  S extends WorkingSlotSchedule = WorkingSlotSchedule,
> {
  dayOfWeek: number;
  slot: WorkingSlot<S>;
  onView: () => void;
}
