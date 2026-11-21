/** A recurring weekly slot; times are `HH:mm` or `HH:mm:ss`. */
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
    start: Date;
    end: Date;
  };

/** What `BaseWorkingSlots` passes to the create container of a day. */
export interface BaseWorkingSlotsCreateProps {
  onClose: () => void;
  dayOfWeek: number;
  /** The moment the column's day starts on the clinic's clocks. */
  date: Date;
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
