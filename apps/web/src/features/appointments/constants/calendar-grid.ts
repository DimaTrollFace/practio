import { parseTime } from '@practio/dates';

/** The first and last time the calendar's rows cover, in minutes. */
export const CALENDAR_GRID_START = parseTime('08:00');
export const CALENDAR_GRID_END = parseTime('20:00');

/** The time column's width and a row's height, in pixels. */
export const CALENDAR_INTERVAL_DIMENSIONS = { width: 64, height: 48 };

// Narrower columns can't fit a name; the calendar scrolls sideways instead.
export const CALENDAR_MIN_COLUMN_WIDTH = 200;
