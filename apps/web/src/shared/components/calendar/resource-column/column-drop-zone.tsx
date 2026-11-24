import { type DragMoveEvent, useDndMonitor, useDroppable } from '@dnd-kit/core';
import { useMemo, useState } from 'react';
import { useCalendar } from '../calendar-context';
import type {
  CalendarDragSource,
  CalendarInterval,
  CalendarRenderers,
  CalendarResource,
} from '../calendar-types';
import { getCollisionRow } from '../collision';
import {
  type CalendarDropColumn,
  getDropCell,
  getDropTarget,
} from '../drop-target';
import styles from './column-drop-zone.module.scss';

export interface ColumnDropZoneProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  /** The column's cells, top to bottom. */
  cells: CalendarInterval[];
  renderDropIndicator: CalendarRenderers<E, R, W>['renderDropIndicator'];
}

/**
 * Covers a resource column as its drop target and shows where a dragged event
 * would land. The cells stay free of dnd-kit: only this thin layer re-renders
 * when the target column changes, and only the hovered one when the row does.
 */
export function ColumnDropZone<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({ resource, cells, renderDropIndicator }: ColumnDropZoneProps<E, R, W>) {
  const { config, validators } = useCalendar<E, R, W>();
  const { checkIsDropAllowed } = validators;

  const data = useMemo(
    (): CalendarDropColumn<R, W> => ({ resource, cells }),
    [resource, cells],
  );
  const { setNodeRef, isOver, active } = useDroppable({
    id: resource.id,
    data,
  });

  // The row changes inside the column without dnd-kit re-rendering anything,
  // so follow it here; React skips the update while the row stays the same.
  const [row, setRow] = useState<number | null>(null);
  const monitor = useMemo(() => {
    const follow = ({ collisions }: DragMoveEvent) => {
      const isOverThisColumn = collisions?.[0]?.id === resource.id;
      const nextRow = isOverThisColumn ? getCollisionRow(collisions) : null;
      setRow(nextRow);
    };
    const reset = () => setRow(null);

    return {
      onDragMove: follow,
      onDragOver: follow,
      onDragEnd: reset,
      onDragCancel: reset,
    };
  }, [resource.id]);
  useDndMonitor(monitor);

  const source = isOver
    ? (active?.data.current as CalendarDragSource<E, R, W> | undefined)
    : undefined;
  const dropTarget = useMemo(() => {
    const target = getDropTarget({
      source,
      over: getDropCell({ column: data, row }),
    });

    if (!target) return null;
    const isAllowed = checkIsDropAllowed(target);

    return isAllowed ? target : null;
  }, [source, data, row, checkIsDropAllowed]);

  const isHighlightShown =
    dropTarget !== null && source !== undefined && row !== null;

  return (
    <div ref={setNodeRef} className={styles.root}>
      {isHighlightShown && (
        <div
          className={styles.cell}
          style={{
            top: row * config.intervalHeight,
            height: config.intervalHeight,
          }}
        >
          {renderDropIndicator({ rect: source.rect, event: dropTarget.event })}
        </div>
      )}
    </div>
  );
}
