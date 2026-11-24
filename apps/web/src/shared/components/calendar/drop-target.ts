import type {
  CalendarDragSource,
  CalendarInterval,
  CalendarResource,
  CalendarValidatorProps,
} from './calendar-types';

/** The data each cell registers as a drop target. */
export interface CalendarDropData<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  interval: CalendarInterval;
}

export interface DropTargetOptions<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  source: CalendarDragSource<E, R, W> | undefined;
  over: CalendarDropData<R, W> | undefined;
}

/**
 * Where a dragged event lands when dropped on a cell: it keeps its length and
 * moves to the cell's day and start. Both the drop indicator and the drop
 * itself use this, so they always agree. Null when nothing is dragged or
 * nothing is under it.
 */
export const getDropTarget = <
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({
  source,
  over,
}: DropTargetOptions<E, R, W>): CalendarValidatorProps<E, R, W> | null => {
  if (!source || !over) return null;

  return {
    event: source.event,
    resource: source.resource,
    toInterval: {
      date: over.interval.date,
      start: over.interval.start,
      end: over.interval.start + source.duration,
    },
    toResource: over.resource,
  };
};
