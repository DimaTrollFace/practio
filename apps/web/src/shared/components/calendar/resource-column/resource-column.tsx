import { useMemo } from 'react';
import { useCalendar } from '../calendar-context';
import type {
  CalendarAdjustIntervalProps,
  CalendarEvent,
  CalendarInterval,
  CalendarRenderers,
  CalendarResource,
} from '../calendar-types';
import { ColumnDropZone } from './column-drop-zone';
import { ResourceCell } from './resource-cell';
import styles from './resource-column.module.scss';

export interface ResourceColumnProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  /** The resource's events. */
  events: CalendarEvent<E>[];
  renderCell: CalendarRenderers<E, R, W>['renderCell'];
  renderDropIndicator: CalendarRenderers<E, R, W>['renderDropIndicator'];
  adjustInterval: (
    props: CalendarAdjustIntervalProps<R, W>,
  ) => CalendarInterval;
}

/** A resource's column of cells, one per grid row. */
export function ResourceColumn<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({
  resource,
  events,
  renderCell,
  renderDropIndicator,
  adjustInterval,
}: ResourceColumnProps<E, R, W>) {
  const { config } = useCalendar<E, R, W>();
  const { date, intervals } = config;

  const cells = useMemo(
    () =>
      intervals.map(({ start, end }) =>
        adjustInterval({ interval: { date, start, end }, resource }),
      ),
    [intervals, date, resource, adjustInterval],
  );

  return (
    <div className={styles.root}>
      {cells.map((interval, index) => (
        <ResourceCell<E, R, W>
          key={index}
          resource={resource}
          interval={interval}
          events={events}
          isFirst={index === 0}
          isLast={index === cells.length - 1}
          renderCell={renderCell}
        />
      ))}
      <ColumnDropZone<E, R, W>
        resource={resource}
        cells={cells}
        renderDropIndicator={renderDropIndicator}
      />
    </div>
  );
}
