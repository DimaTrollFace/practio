import type { TimeRange } from '@practio/dates';
import type { ReactNode, SyntheticEvent } from 'react';

/** The edge of an event that is being dragged to resize it. */
export enum ResizeDirection {
  Top = 'top',
  Bottom = 'bottom',
}

/**
 * A stretch of one clinic day on the clinic's wall clock, as the API stores
 * it: `start` is included and `end` is not. There is no time zone, so rows
 * and events line up on daylight-saving days too.
 */
export interface CalendarInterval extends TimeRange {
  /** The clinic calendar day, `YYYY-MM-DD`. */
  date: string;
}

export interface CalendarEvent<E = unknown> extends CalendarInterval {
  id: string;
  /** The resource (column) the event belongs to. */
  resourceId: string;
  /**
   * True for an event that doesn't occupy its time, such as a cancelled visit.
   * It never takes the first lane, so the time under it stays reachable.
   */
  isTimeFree?: boolean;
  data: E;
}

export interface CalendarResource<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  id: string;
  title: string;
  data: R;
  /** When the resource is available; the default validators drop only inside them. */
  workingSlots: W[];
}

export interface CalendarDimensions {
  width: number;
  height: number;
}

/** A box in pixels inside the calendar grid; `left` is counted from the inline start. */
export interface CalendarRect extends CalendarDimensions {
  top: number;
  left: number;
}

export interface CalendarClasses {
  body: string;
  /** The time column. */
  intervals: string;
  /** The container of the resource columns and the events. */
  columns: string;
  group: string;
  resource: string;
}

// Render props

export interface CalendarRenderCellProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  workingSlot: W | null;
  interval: CalendarInterval;
  events: CalendarEvent<E>[];
  isAvailable: boolean;
  isFirst: boolean;
  isLast: boolean;
}

export interface CalendarRenderResourceProps<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
}

export interface CalendarRenderGroupHeaderProps<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  group: string;
  resources: CalendarResource<R, W>[];
}

export interface CalendarRenderIntervalProps {
  /** The row's times of day; rows have no date, each column has its own. */
  interval: TimeRange;
  isFirst: boolean;
  isLast: boolean;
}

export interface CalendarRenderEventProps<E = unknown> {
  event: CalendarEvent<E>;
  rect: CalendarRect;
  isResizable: boolean;
  isDraggable: boolean;
  isDragging: boolean;
}

export interface CalendarRenderDropIndicatorProps<E = unknown> {
  rect: CalendarRect;
  event: CalendarEvent<E>;
}

export interface CalendarRenderResizeHandlerProps {
  direction: ResizeDirection;
  /**
   * Call from `onPointerDown`. Give the element `touch-action: none`, or on a
   * touch screen the browser scrolls instead and cancels the resize.
   */
  onStart: (event: SyntheticEvent) => void;
}

export interface CalendarRenderResizeIndicatorProps {
  isValid: boolean;
  rect: CalendarRect;
  interval: CalendarInterval;
}

export interface CalendarRenderers<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  renderResource: (props: CalendarRenderResourceProps<R, W>) => ReactNode;
  renderInterval: (props: CalendarRenderIntervalProps) => ReactNode;
  renderCell: (props: CalendarRenderCellProps<E, R, W>) => ReactNode;
  renderEvent: (props: CalendarRenderEventProps<E>) => ReactNode;
  renderDropIndicator: (
    props: CalendarRenderDropIndicatorProps<E>,
  ) => ReactNode;
  renderResizeIndicator: (
    props: CalendarRenderResizeIndicatorProps,
  ) => ReactNode;
  renderResizeHandler: (props: CalendarRenderResizeHandlerProps) => ReactNode;
}

// Callbacks

export interface CalendarAdjustIntervalProps<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  /** A grid row on the calendar's `date`. */
  interval: CalendarInterval;
  resource: CalendarResource<R, W>;
}

export interface CalendarDragEndProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  event: CalendarEvent<E>;
  interval: CalendarInterval;
  resource: CalendarResource<R, W>;
}

export interface CalendarResizeEndProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  event: CalendarEvent<E>;
  direction: ResizeDirection;
  interval: CalendarInterval;
  resource: CalendarResource<R, W>;
}

/** What is being dragged: the data of the dragged event's `useDraggable`. */
export interface CalendarDragSource<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  event: CalendarEvent<E>;
  resource: CalendarResource<R, W>;
  /** The event's length in minutes. */
  duration: number;
  rect: CalendarRect;
}

// Validators

export interface CalendarValidatorProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  event: CalendarEvent<E>;
  resource: CalendarResource<R, W>;
  toInterval: CalendarInterval;
  toResource: CalendarResource<R, W>;
}

export interface CalendarValidatorCellProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  interval: CalendarInterval;
  resource: CalendarResource<R, W>;
  events: CalendarEvent<E>[];
}

export interface CalendarValidators<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  /** May the event be picked up? Asked in place, before any drag. */
  checkIsDraggable: (props: CalendarValidatorProps<E, R, W>) => boolean;
  /** May the event's edges be dragged? Asked in place, before any resize. */
  checkIsResizable: (props: CalendarValidatorProps<E, R, W>) => boolean;
  /** May the dragged event land on `toResource` at `toInterval`? */
  checkIsDropAllowed: (props: CalendarValidatorProps<E, R, W>) => boolean;
  /** May the resized event end up at `toInterval`? */
  checkIsResizeAllowed: (props: CalendarValidatorProps<E, R, W>) => boolean;
  /** Is the cell free to use? Decides `isAvailable` in `renderCell`. */
  checkIsCellAvailable: (props: CalendarValidatorCellProps<E, R, W>) => boolean;
}

/** The grid settings every part of the calendar reads. */
export interface CalendarConfig {
  /** Minutes per row. */
  step: number;
  /** The clinic day, `YYYY-MM-DD`, the rows are on before `adjustInterval`. */
  date: string;
  /** When the grid starts, in minutes since midnight. */
  start: number;
  /** When the grid ends, in minutes since midnight. */
  end: number;
  /** The rows of the grid, from `start` to `end`. */
  intervals: TimeRange[];
  /** Width of the time column in pixels. */
  intervalWidth: number;
  /** Height of one row in pixels. */
  intervalHeight: number;
  isRtl: boolean;
}
