export const CALENDAR_CONSTANTS = {
  /** Height of the resize handles in pixels. */
  RESIZE_HANDLE_HEIGHT: 8,
  /** Height of the resize handles on touch screens, big enough for a finger. */
  RESIZE_HANDLE_HEIGHT_COARSE: 16,

  /**
   * How long a finger rests on an event before it starts dragging, in ms;
   * a quicker swipe scrolls the calendar instead.
   */
  TOUCH_DRAG_DELAY: 250,
  /** How far the finger may drift during that wait, in pixels. */
  TOUCH_DRAG_TOLERANCE: 5,

  /**
   * How long the pointer rests on an event that shares its column before it
   * grows to the whole column, in ms.
   */
  EVENT_EXPAND_DELAY: 1000,

  /** Shortest event a resize can make, in grid steps. */
  MIN_EVENT_DURATION_STEPS: 1,

  DEFAULT_STEP: 30,
  DEFAULT_INTERVAL_WIDTH: 100,
  DEFAULT_INTERVAL_HEIGHT: 100,
} as const;
