import type {
  CalendarDragSource,
  CalendarInterval,
  CalendarResource,
  CalendarValidatorProps,
} from './calendar-types';

/** The data each column registers as a drop target. */
export interface CalendarDropColumn<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  /** The column's cells, top to bottom, as the grid shows them. */
  cells: CalendarInterval[];
}

/** The cell a dragged event is over. */
export interface CalendarDropData<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  interval: CalendarInterval;
}

export interface DropCellOptions<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  column: CalendarDropColumn<R, W> | undefined;
  /** The row collision detection picked in `column`. */
  row: number | null;
}

/** The cell at `row` of `column`; undefined when either is missing. */
export const getDropCell = <
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({
  column,
  row,
}: DropCellOptions<R, W>): CalendarDropData<R, W> | undefined => {
  const interval = row === null ? undefined : column?.cells[row];
  if (!column || !interval) return undefined;

  return { resource: column.resource, interval };
};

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
