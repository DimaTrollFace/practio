import { useMemo } from 'react';
import { useCalendar } from '../calendar-context';
import type {
  CalendarEvent,
  CalendarInterval,
  CalendarRenderers,
  CalendarResource,
} from '../calendar-types';
import { useCellSize } from '../cell-size-context';
import {
  checkIsIntersecting,
  checkIsIntervalInside,
  formatClockTime,
} from '../intervals';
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
}

/** One row of a resource column. Drops land through the column's `ColumnDropZone`. */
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
}: ResourceCellProps<E, R, W>) {
  const { config, validators } = useCalendar<E, R, W>();
  const { cellWidth } = useCellSize();
  const { checkIsCellAvailable } = validators;

  const startTime = formatClockTime(interval.start);

  const cellEvents = useMemo(
    () => events.filter((event) => checkIsIntersecting(interval, event)),
    [events, interval],
  );

  const workingSlot = useMemo(
    () =>
      resource.workingSlots.find((slot) =>
        checkIsIntervalInside(interval, [slot]),
      ) ?? null,
    [resource.workingSlots, interval],
  );

  const isAvailable = useMemo(
    () => checkIsCellAvailable({ interval, resource, events: cellEvents }),
    [checkIsCellAvailable, interval, resource, cellEvents],
  );

  return (
    <div
      className={styles.root}
      style={{ width: cellWidth, height: config.intervalHeight }}
      data-testid="calendar-cell"
      // Which cell this is, for tests: its column and start time.
      data-resource-id={resource.id}
      data-start={startTime}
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
    </div>
  );
}
