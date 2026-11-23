import { useDroppable } from '@dnd-kit/core';
import { useMemo } from 'react';
import { useCalendar } from '../calendar-context';
import type {
  CalendarDragSource,
  CalendarEvent,
  CalendarInterval,
  CalendarRenderers,
  CalendarResource,
} from '../calendar-types';
import { useCellSize } from '../cell-size-context';
import { type CalendarDropData, getDropTarget } from '../drop-target';
import { intervalsIntersect, isIntervalInside } from '../intervals';
import styles from './resource-cell.module.scss';

export interface ResourceCellProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  interval: CalendarInterval;
  /** The resource's events; the cell picks the ones that overlap it. */
  events: CalendarEvent<E>[];
  isFirst: boolean;
  isLast: boolean;
  renderCell: CalendarRenderers<E, R, W>['renderCell'];
  renderDropIndicator: CalendarRenderers<E, R, W>['renderDropIndicator'];
}

/** One row of a resource column; a drop target for dragged events. */
export function ResourceCell<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({
  resource,
  interval,
  events,
  isFirst,
  isLast,
  renderCell,
  renderDropIndicator,
}: ResourceCellProps<E, R, W>) {
  const { config, validators } = useCalendar<E, R, W>();
  const { cellWidth } = useCellSize();
  const { canDrop, cellAvailable } = validators;

  const data = useMemo(
    (): CalendarDropData<R, W> => ({ resource, interval }),
    [resource, interval],
  );
  const { setNodeRef, isOver, active } = useDroppable({
    id: `${resource.id}__${interval.date}__${interval.start}`,
    data,
  });

  const cellEvents = useMemo(
    () => events.filter((event) => intervalsIntersect(interval, event)),
    [events, interval],
  );

  const workingSlot = useMemo(
    () =>
      resource.workingSlots.find((slot) =>
        isIntervalInside(interval, [slot]),
      ) ?? null,
    [resource.workingSlots, interval],
  );

  const isAvailable = useMemo(
    () => cellAvailable({ interval, resource, events: cellEvents }),
    [cellAvailable, interval, resource, cellEvents],
  );

  const source = active?.data.current as
    | CalendarDragSource<E, R, W>
    | undefined;
  const dropTarget = useMemo(() => {
    if (!isOver) return null;
    const target = getDropTarget({ source, over: data });

    return target && canDrop(target) ? target : null;
  }, [isOver, source, data, canDrop]);

  return (
    <div
      ref={setNodeRef}
      className={styles.root}
      style={{ width: cellWidth, height: config.intervalHeight }}
      data-testid="calendar-cell"
    >
      {renderCell({
        resource,
        workingSlot,
        interval,
        events: cellEvents,
        isAvailable,
        isFirst,
        isLast,
      })}
      {dropTarget &&
        source &&
        renderDropIndicator({ rect: source.rect, event: dropTarget.event })}
    </div>
  );
}
