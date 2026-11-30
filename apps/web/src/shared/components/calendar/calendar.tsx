import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { restrictToParentElement } from '@dnd-kit/modifiers';
import clsx from 'clsx';
import { groupBy } from 'lodash';
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useMemo,
} from 'react';
import {
  type CalendarColumn,
  type CalendarContextValue,
  CalendarProvider,
} from './calendar-context';
import type {
  CalendarAdjustIntervalProps,
  CalendarClasses,
  CalendarConfig,
  CalendarDimensions,
  CalendarDragEndProps,
  CalendarDragSource,
  CalendarEvent,
  CalendarInterval,
  CalendarRenderers,
  CalendarRenderGroupHeaderProps,
  CalendarResizeEndProps,
  CalendarResource,
  CalendarValidators,
} from './calendar-types';
import { CellSizeProvider } from './cell-size-context';
import { createColumnCollisionDetection, getCollisionRow } from './collision';
import { CALENDAR_CONSTANTS } from './constants';
import { DEFAULT_RENDERERS } from './defaults';
import { DragStateProvider } from './drag-state-context';
import {
  type CalendarDropColumn,
  getDropCell,
  getDropTarget,
} from './drop-target';
import { EventItem } from './event-item';
import { makeIntervals } from './geometry';
import { layoutEvents, SINGLE_LANE } from './layout';
import { ResizeOverlay, ResizeProvider } from './resize';
import { ResourceColumn } from './resource-column';
import { ResourceHeader } from './resource-header';
import { TimeColumn } from './time-column';
import { DEFAULT_VALIDATORS } from './validators';
import styles from './calendar.module.scss';

const MODIFIERS = [restrictToParentElement];
const NO_EVENTS: never[] = [];
const UNGROUPED = 'root';

const keepInterval = ({ interval }: CalendarAdjustIntervalProps) => interval;

/** Any `div` props; they go to the root. */
export type CalendarProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> = Omit<ComponentProps<'div'>, 'children' | 'onDragEnd'> &
  Partial<CalendarRenderers<E, R, W>> & {
    classes?: Partial<CalendarClasses>;
    /** When the grid starts, in minutes since midnight (`parseTime('08:00')`). */
    start: number;
    /** When the grid ends, in minutes since midnight. */
    end: number;
    /** The clinic day, `YYYY-MM-DD`, of every column unless `adjustInterval` moves it. */
    date: string;
    events: CalendarEvent<E>[];
    /** The columns (rooms, employees, days…), in display order within each group. */
    resources: CalendarResource<R, W>[];
    /** Minutes per row; 30 by default. */
    step?: number;
    /** `width` is the time column's width and `height` one row's height, in pixels. */
    intervalDimensions?: Partial<CalendarDimensions>;
    /** Replace any of the default validators, which allow drops and resizes only inside working slots. */
    validators?: Partial<CalendarValidators<E, R, W>>;
    /** Lays the grid out right to left. */
    isRtl?: boolean;
    /** Groups the columns under group headers; the key is the group's name. */
    groupResources?: (resource: CalendarResource<R, W>) => string;
    renderGroupHeader?: (
      props: CalendarRenderGroupHeaderProps<R, W>,
    ) => ReactNode;
    /**
     * Maps a grid row to a column's own interval, e.g. to the column's day in a
     * week view. Keep the times: events are drawn by their time of day.
     */
    adjustInterval?: (
      props: CalendarAdjustIntervalProps<R, W>,
    ) => CalendarInterval;
    /** Called when an event is dropped where `validators.checkIsDropAllowed` allows. */
    onDragEnd?: (props: CalendarDragEndProps<E, R, W>) => void;
    /** Called when a resize ends where `validators.checkIsResizeAllowed` allows. */
    onResizeEnd?: (props: CalendarResizeEndProps<E, R, W>) => void;
  };

/**
 * A day grid of resources (columns) and time rows with events placed over it.
 * Events can be dragged between cells and resized from their edges; the
 * validators decide what is allowed and the callbacks report the result.
 * All times are the clinic's wall clock: a day and minutes since midnight.
 */
export function Calendar<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({
  classes,
  className,
  style,
  start,
  end,
  date,
  events,
  resources,
  step = CALENDAR_CONSTANTS.DEFAULT_STEP,
  intervalDimensions,
  validators: customValidators,
  isRtl = false,
  groupResources,
  renderGroupHeader,
  adjustInterval = keepInterval,
  onDragEnd,
  onResizeEnd,
  renderResource = DEFAULT_RENDERERS.renderResource,
  renderInterval = DEFAULT_RENDERERS.renderInterval,
  renderCell = DEFAULT_RENDERERS.renderCell,
  renderEvent = DEFAULT_RENDERERS.renderEvent,
  renderDropIndicator = DEFAULT_RENDERERS.renderDropIndicator,
  renderResizeIndicator = DEFAULT_RENDERERS.renderResizeIndicator,
  renderResizeHandler = DEFAULT_RENDERERS.renderResizeHandler,
  ...rest
}: CalendarProps<E, R, W>) {
  const intervalWidth =
    intervalDimensions?.width || CALENDAR_CONSTANTS.DEFAULT_INTERVAL_WIDTH;
  const intervalHeight =
    intervalDimensions?.height || CALENDAR_CONSTANTS.DEFAULT_INTERVAL_HEIGHT;

  const intervals = useMemo(
    () => makeIntervals({ start, end, step }),
    [start, end, step],
  );

  const config = useMemo(
    (): CalendarConfig => ({
      step,
      date,
      start,
      end,
      intervals,
      intervalWidth,
      intervalHeight,
      isRtl,
    }),
    [step, date, start, end, intervals, intervalWidth, intervalHeight, isRtl],
  );

  const checkIsDraggable =
    customValidators?.checkIsDraggable ?? DEFAULT_VALIDATORS.checkIsDraggable;
  const checkIsResizable =
    customValidators?.checkIsResizable ?? DEFAULT_VALIDATORS.checkIsResizable;
  const checkIsDropAllowed =
    customValidators?.checkIsDropAllowed ??
    DEFAULT_VALIDATORS.checkIsDropAllowed;
  const checkIsResizeAllowed =
    customValidators?.checkIsResizeAllowed ??
    DEFAULT_VALIDATORS.checkIsResizeAllowed;
  const checkIsCellAvailable =
    customValidators?.checkIsCellAvailable ??
    DEFAULT_VALIDATORS.checkIsCellAvailable;
  const validators = useMemo(
    (): CalendarValidators<E, R, W> => ({
      checkIsDraggable,
      checkIsResizable,
      checkIsDropAllowed,
      checkIsResizeAllowed,
      checkIsCellAvailable,
    }),
    [
      checkIsDraggable,
      checkIsResizable,
      checkIsDropAllowed,
      checkIsResizeAllowed,
      checkIsCellAvailable,
    ],
  );

  // Groups in first-seen order; the columns follow them left to right.
  const groups = useMemo(
    () =>
      Object.entries(
        groupResources
          ? groupBy(resources, groupResources)
          : { [UNGROUPED]: resources },
      ),
    [resources, groupResources],
  );
  const orderedResources = useMemo(
    () => groups.flatMap(([, grouped]) => grouped),
    [groups],
  );
  const columns = useMemo(
    () =>
      Object.fromEntries(
        orderedResources.map((resource, index) => [
          resource.id,
          { resource, index },
        ]),
      ) as Record<string, CalendarColumn<R, W>>,
    [orderedResources],
  );

  const eventsByResource = useMemo(
    () => groupBy(events, (event) => event.resourceId),
    [events],
  );
  // An event whose resource isn't shown has nowhere to go.
  const shownEvents = useMemo(
    () => events.filter((event) => columns[event.resourceId]),
    [events, columns],
  );
  // Overlapping events sit side by side; see `CalendarEvent.isTimeFree`.
  const eventLanes = useMemo(() => layoutEvents(shownEvents), [shownEvents]);

  const contextValue = useMemo(
    (): CalendarContextValue<E, R, W> => ({ config, columns, validators }),
    [config, columns, validators],
  );

  const handleDragEnd = useCallback(
    ({ active, over, collisions }: DragEndEvent) => {
      const target = getDropTarget({
        source: active.data.current as CalendarDragSource<E, R, W> | undefined,
        over: getDropCell({
          column: over?.data.current as CalendarDropColumn<R, W> | undefined,
          row: getCollisionRow(collisions),
        }),
      });
      if (!target || !checkIsDropAllowed(target)) return;

      onDragEnd?.({
        event: target.event,
        interval: target.toInterval,
        resource: target.toResource,
      });
    },
    [onDragEnd, checkIsDropAllowed],
  );

  const collisionDetection = useMemo(
    () => createColumnCollisionDetection(intervalHeight),
    [intervalHeight],
  );

  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 1 },
  });
  // Touch drags start on a long press, so a swipe over events still scrolls.
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: {
      delay: CALENDAR_CONSTANTS.TOUCH_DRAG_DELAY,
      tolerance: CALENDAR_CONSTANTS.TOUCH_DRAG_TOLERANCE,
    },
  });
  const keyboardSensor = useSensor(KeyboardSensor);
  const sensors = useSensors(mouseSensor, touchSensor, keyboardSensor);
  const direction = isRtl ? 'rtl' : undefined;

  return (
    <CalendarProvider value={contextValue}>
      <CellSizeProvider>
        <ResizeProvider<E, R, W> onResizeEnd={onResizeEnd}>
          <DndContext
            collisionDetection={collisionDetection}
            modifiers={MODIFIERS}
            onDragEnd={handleDragEnd}
            sensors={sensors}
          >
            <DragStateProvider>
              <div
                data-testid="calendar"
                dir={direction}
                {...rest}
                className={clsx(styles.root, className)}
                style={
                  {
                    '--calendar-resize-handle-height': `${CALENDAR_CONSTANTS.RESIZE_HANDLE_HEIGHT}px`,
                    '--calendar-resize-handle-height-coarse': `${CALENDAR_CONSTANTS.RESIZE_HANDLE_HEIGHT_COARSE}px`,
                    '--calendar-event-expand-delay': `${CALENDAR_CONSTANTS.EVENT_EXPAND_DELAY}ms`,
                    ...style,
                  } as CSSProperties
                }
              >
                <ResourceHeader<R, W>
                  groups={groups}
                  columnCount={orderedResources.length}
                  renderResource={renderResource}
                  renderGroupHeader={renderGroupHeader}
                  classes={classes}
                />
                <div className={clsx(styles.body, classes?.body)}>
                  <TimeColumn
                    className={classes?.intervals}
                    renderInterval={renderInterval}
                  />
                  <div className={clsx(styles.columns, classes?.columns)}>
                    {orderedResources.map((resource) => (
                      <ResourceColumn<E, R, W>
                        key={resource.id}
                        resource={resource}
                        events={eventsByResource[resource.id] ?? NO_EVENTS}
                        renderCell={renderCell}
                        renderDropIndicator={renderDropIndicator}
                        adjustInterval={adjustInterval}
                      />
                    ))}
                    {shownEvents.map((event) => {
                      const column = columns[event.resourceId];
                      const lane = eventLanes.get(event.id) ?? SINGLE_LANE;

                      return (
                        <EventItem<E, R, W>
                          key={event.id}
                          event={event}
                          resource={column.resource}
                          columnIndex={column.index}
                          lane={lane}
                          renderEvent={renderEvent}
                          renderResizeHandler={renderResizeHandler}
                        />
                      );
                    })}
                    <ResizeOverlay
                      renderResizeIndicator={renderResizeIndicator}
                    />
                  </div>
                </div>
              </div>
            </DragStateProvider>
          </DndContext>
        </ResizeProvider>
      </CellSizeProvider>
    </CalendarProvider>
  );
}
