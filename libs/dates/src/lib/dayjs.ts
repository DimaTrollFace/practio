import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
import isoWeek from 'dayjs/plugin/isoWeek.js';
import localizedFormat from 'dayjs/plugin/localizedFormat.js';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';

// The one Day.js setup for the repo: import `dayjs` from here, not from the
// package, so every caller has these plugins. Extending only adds methods;
// no global locale or zone is set.
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);
dayjs.extend(isoWeek);
dayjs.extend(localizedFormat);

export { dayjs };
export type { ConfigType, Dayjs } from 'dayjs';
// Type-only re-exports stay in the emitted .d.ts, and with them the methods
// each plugin declares on Day.js, for code that reads the declarations.
export type { default as CustomParseFormatPlugin } from 'dayjs/plugin/customParseFormat.js';
export type { default as IsoWeekPlugin } from 'dayjs/plugin/isoWeek.js';
export type { default as LocalizedFormatPlugin } from 'dayjs/plugin/localizedFormat.js';
export type { default as TimezonePlugin } from 'dayjs/plugin/timezone.js';
export type { default as UtcPlugin } from 'dayjs/plugin/utc.js';
