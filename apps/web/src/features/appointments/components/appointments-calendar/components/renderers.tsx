import type {
  CalendarRenderCellProps,
  CalendarRenderDropIndicatorProps,
  CalendarRenderEventProps,
  CalendarRenderGroupHeaderProps,
  CalendarRenderIntervalProps,
  CalendarRenderResizeHandlerProps,
  CalendarRenderResizeIndicatorProps,
  CalendarRenderResourceProps,
} from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import type { CalendarColumnData } from '../../../utils/calendar-mapping';
import { CellAvailable } from './cell-available';
import { CellDisabled } from './cell-disabled';
import { CellEmpty } from './cell-empty';
import { DayHeader } from './day-header';
import { DropIndicator } from './drop-indicator';
import { EventCard } from './event-card';
import { Interval } from './interval';
import { ResizeHandler } from './resize-handler';
import { ResizeIndicator } from './resize-indicator';
import { Resource } from './resource';

// The appointments calendar's renderers for the shared `Calendar`. They are
// module constants, so the calendar's memoized parts keep them across renders;
// what they need beyond their props comes from `AppointmentsCalendarProvider`.

/**
 * A cell taken by an appointment is plain, a free working one can be booked,
 * the rest are shaded. A cancelled or no-show appointment leaves its cell free.
 */
export const renderCell = (
  props: CalendarRenderCellProps<Appointment, CalendarColumnData>,
) => {
  const isTaken = props.events.some((event) => !event.isTimeFree);

  if (isTaken) return <CellEmpty {...props} />;
  if (props.isAvailable) return <CellAvailable {...props} />;

  return <CellDisabled {...props} />;
};

/** The columns are grouped by day; the group's name is its `YYYY-MM-DD`. */
export const renderGroupHeader = ({
  group,
}: CalendarRenderGroupHeaderProps<CalendarColumnData>) => (
  <DayHeader date={group} />
);

export const renderResource = (
  props: CalendarRenderResourceProps<CalendarColumnData>,
) => <Resource {...props} />;

export const renderInterval = (props: CalendarRenderIntervalProps) => (
  <Interval {...props} />
);

export const renderEvent = (props: CalendarRenderEventProps<Appointment>) => (
  <EventCard {...props} />
);

export const renderDropIndicator = (
  props: CalendarRenderDropIndicatorProps<Appointment>,
) => <DropIndicator {...props} />;

export const renderResizeIndicator = (
  props: CalendarRenderResizeIndicatorProps,
) => <ResizeIndicator {...props} />;

export const renderResizeHandler = (
  props: CalendarRenderResizeHandlerProps,
) => <ResizeHandler {...props} />;
