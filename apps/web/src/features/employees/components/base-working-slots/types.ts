import type { DayOfWeek } from '@practio/dates';

/** A recurring weekly slot; times are `HH:mm` or `HH:mm:ss`. */
export interface WorkingSlotSchedule {
  id: number;
  title: string;

  dayOfWeek: DayOfWeek;

  startTime: string;
  endTime: string;
}

export type WorkingSlot<S extends WorkingSlotSchedule = WorkingSlotSchedule> =
  S & {
    start: Date;
    end: Date;
  };

/** What `BaseWorkingSlots` passes to the create container of a day. */
export interface BaseWorkingSlotsCreateProps {
  onClose: () => void;
  dayOfWeek: DayOfWeek;
}

/** What `BaseWorkingSlots` passes to the view container of a slot. */
export interface BaseWorkingSlotsViewProps<
  S extends WorkingSlotSchedule = WorkingSlotSchedule,
> {
  dayOfWeek: DayOfWeek;
  slot: WorkingSlot<S>;
  onEdit: () => void;
}

/** What `BaseWorkingSlots` passes to the edit container of a slot. */
export interface BaseWorkingSlotsEditProps<
  S extends WorkingSlotSchedule = WorkingSlotSchedule,
> {
  dayOfWeek: DayOfWeek;
  slot: WorkingSlot<S>;
  onView: () => void;
}
