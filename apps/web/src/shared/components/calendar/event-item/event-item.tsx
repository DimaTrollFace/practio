import { useDraggable } from '@dnd-kit/core';
import clsx from 'clsx';
import {
  type CSSProperties,
  type SyntheticEvent,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useMergeRef } from '@/shared/hooks/use-merge-ref';
import { useCalendar } from '../calendar-context';
import {
  type CalendarDragSource,
  type CalendarEvent,
  type CalendarInterval,
  type CalendarRenderers,
  type CalendarResource,
  type CalendarValidatorProps,
  ResizeDirection,
} from '../calendar-types';
import { useCellSize } from '../cell-size-context';
import { calculateEventRect } from '../geometry';
import { durationInMinutes } from '../intervals';
import type { EventLane } from '../layout';
import { useResizeActions } from '../resize';
import { EventItemContent } from './event-item-content';
import styles from './event-item.module.scss';

export interface EventItemProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  event: CalendarEvent<E>;
  /** The event's resource; the calendar renders only events whose resource is shown. */
  resource: CalendarResource<R, W>;
  columnIndex: number;
  /** The event's share of the column, when it overlaps others. */
  lane: EventLane;
  renderEvent: CalendarRenderers<E, R, W>['renderEvent'];
  renderResizeHandler: CalendarRenderers<E, R, W>['renderResizeHandler'];
}

/**
 * An event placed over the grid: draggable, with resize handles when allowed.
 * An event that shares its column with others grows to the whole column after
 * a long hover (CSS only, see the module).
 *
 * `useDraggable` re-renders this shell whenever dnd-kit's state changes, so it
 * stays thin: the event body lives in the memoized `EventItemContent`.
 */
export function EventItem<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({
  event,
  resource,
  columnIndex,
  lane,
  renderEvent,
  renderResizeHandler,
}: EventItemProps<E, R, W>) {
  const elementRef = useRef<HTMLDivElement>(null);
  const { config, validators } = useCalendar<E, R, W>();
  const { cellWidth } = useCellSize();
  const { startResize, isResizing } = useResizeActions<E, R, W>();
  const { checkIsDraggable, checkIsResizable } = validators;
  const { start, step, intervalHeight } = config;

  const rect = useMemo(
    () =>
      calculateEventRect({
        event,
        gridStart: start,
        columnIndex,
        columnWidth: cellWidth,
        lane,
        step,
        intervalHeight,
      }),
    [event, start, columnIndex, cellWidth, lane, step, intervalHeight],
  );

  const inPlace = useMemo(
    (): CalendarValidatorProps<E, R, W> => ({
      event,
      resource,
      toInterval: { date: event.date, start: event.start, end: event.end },
      toResource: resource,
    }),
    [event, resource],
  );
  const isDraggable = useMemo(
    () => checkIsDraggable(inPlace),
    [checkIsDraggable, inPlace],
  );
  const isResizable = useMemo(
    () => checkIsResizable(inPlace),
    [checkIsResizable, inPlace],
  );

  const handleResizeStart = useCallback(
    (direction: ResizeDirection, e: SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const element = elementRef.current;
      if (!element) return;

      startResize({ event, resource, direction, rect, element });
    },
    [event, resource, rect, startResize],
  );
  const top = useMemo(
    () => ({
      direction: ResizeDirection.Top,
      onStart: (e: SyntheticEvent) => handleResizeStart(ResizeDirection.Top, e),
    }),
    [handleResizeStart],
  );
  const bottom = useMemo(
    () => ({
      direction: ResizeDirection.Bottom,
      onStart: (e: SyntheticEvent) =>
        handleResizeStart(ResizeDirection.Bottom, e),
    }),
    [handleResizeStart],
  );

  const dragSource = useMemo(
    (): CalendarDragSource<E, R, W> => ({
      event,
      resource,
      duration: durationInMinutes(event),
      rect,
    }),
    [event, resource, rect],
  );
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: event.id,
    data: dragSource,
    disabled: isResizing || !isDraggable,
  });
  const ref = useMergeRef(elementRef, setNodeRef);

  const isSharingColumn = lane.count > 1;
  const isExpandable = isSharingColumn && !isDragging && !isResizing;
  const dragTransform = transform
    ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
    : undefined;
  const columnLeft = columnIndex * cellWidth;
  const style = {
    top: rect.top,
    height: rect.height,
    transform: dragTransform,
    '--event-left': `${rect.left}px`,
    '--event-width': `${rect.width}px`,
    '--column-left': `${columnLeft}px`,
    '--column-width': `${cellWidth}px`,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={clsx(
        styles.root,
        isDragging && styles.dragging,
        isExpandable && styles.expandable,
      )}
      style={style}
      data-testid="calendar-event"
    >
      {isResizable && renderResizeHandler(top)}
      {/* The focusable drag handle: key events start at the focused element and
          bubble up, so the keyboard sensor's listeners must sit on it too. */}
      <div
        {...attributes}
        {...listeners}
        ref={setActivatorNodeRef}
        className={styles.content}
      >
        <EventItemContent<E>
          event={event}
          rect={rect}
          isResizable={isResizable}
          isDraggable={isDraggable}
          isDragging={isDragging}
          renderEvent={renderEvent}
        />
      </div>
      {isResizable && renderResizeHandler(bottom)}
    </div>
  );
}
