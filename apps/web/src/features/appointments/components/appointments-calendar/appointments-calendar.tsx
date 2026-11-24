import { Permission } from '@practio/permissions';
import { useDeferredValue, useMemo } from 'react';
import { Calendar } from '@/shared/components/calendar';
import {
  ListResult,
  type ListResultProps,
} from '@/shared/components/list-result';
import { useListStateContext } from '@/shared/hooks/list-state';
import { useCheckPermission } from '@/entities/session';
import {
  CALENDAR_GRID_END,
  CALENDAR_GRID_START,
  CALENDAR_INTERVAL_DIMENSIONS,
  CALENDAR_MIN_COLUMN_WIDTH,
} from '../../constants/calendar-grid';
import { useCalendarWeek } from '../../hooks/use-calendar-week';
import type { Appointment } from '../../types/appointment';
import type { CalendarFilters } from '../../utils/calendar-params';
import {
  type CalendarColumnData,
  filterByPatient,
  filterByRoles,
  findDayEndIds,
  groupByDate,
  toCalendarEvents,
  toCalendarResources,
  toColumnDay,
} from '../../utils/calendar-mapping';
import { renderCell } from './components/render-cell';
import { renderDropIndicator } from './components/render-drop-indicator';
import { renderEvent } from './components/render-event';
import { renderGroupHeader } from './components/render-group-header';
import { renderInterval } from './components/render-interval';
import { renderResizeHandler } from './components/render-resize-handler';
import { renderResizeIndicator } from './components/render-resize-indicator';
import { renderResource } from './components/render-resource';
import { AppointmentsCalendarProvider } from './context/appointments-calendar-context';
import { useCalendarData } from './hooks/use-calendar-data';
import { useCalendarMove } from './hooks/use-calendar-move';
import { useCalendarNow } from './hooks/use-calendar-now';
import { useCalendarValidators } from './hooks/use-calendar-validators';
import styles from './appointments-calendar.module.scss';

const CALENDAR_CLASSES = { resource: styles.resource };

/** Any `ListResult` props but its state; they go to the scrolling root. */
export type AppointmentsCalendarProps = Omit<
  ListResultProps,
  'children' | 'isEmpty' | 'isLoading' | 'isError' | 'onRetry'
>;

/**
 * The week's appointments for the filters of `AppointmentsCalendarDataProvider`
 * above: the week picks what the server sends; the search and roles only
 * narrow what is already loaded. A group of columns per day, a column per employee,
 * shaded outside their working hours. With write access a free working cell
 * books an appointment, and appointments can be dragged and resized.
 */
export function AppointmentsCalendar(props: AppointmentsCalendarProps) {
  const {
    state: { filters },
  } = useListStateContext<CalendarFilters>();
  const { search, roles } = filters;
  const { week } = useCalendarWeek(filters.week);
  const checkIsPermitted = useCheckPermission();
  const isWriteAllowed = checkIsPermitted(Permission.CalendarWrite);
  const now = useCalendarNow(week.from);
  const query = useDeferredValue(search);

  const range = useMemo(
    () => ({ from: week.from, to: week.to }),
    [week.from, week.to],
  );
  const { schedules, appointments, isError, isLoading, isFetching, retry } =
    useCalendarData(range);
  const handleMove = useCalendarMove(range);
  const validators = useCalendarValidators({
    appointments,
    now,
    isWriteAllowed,
  });

  const resources = useMemo(
    () => toCalendarResources(filterByRoles({ schedules, roles })),
    [schedules, roles],
  );
  const dayEndIds = useMemo(() => findDayEndIds(resources), [resources]);
  const events = useMemo(
    () =>
      toCalendarEvents({
        appointments: filterByPatient({ appointments, query }),
        resources,
      }),
    [appointments, query, resources],
  );

  const isAnyColumn = resources.length > 0;
  const isEmpty = !isLoading && !isAnyColumn;
  const minWidth =
    CALENDAR_INTERVAL_DIMENSIONS.width +
    resources.length * CALENDAR_MIN_COLUMN_WIDTH;

  return (
    <AppointmentsCalendarProvider
      isWriteAllowed={isWriteAllowed}
      today={now.date}
      dayEndIds={dayEndIds}
    >
      <ListResult
        data-testid="appointments-calendar"
        {...props}
        isEmpty={isEmpty}
        isLoading={isFetching}
        isError={isError}
        onRetry={retry}
      >
        {isAnyColumn && (
          <Calendar<Appointment, CalendarColumnData>
            style={{ minWidth }}
            start={CALENDAR_GRID_START}
            end={CALENDAR_GRID_END}
            date={week.from}
            events={events}
            resources={resources}
            intervalDimensions={CALENDAR_INTERVAL_DIMENSIONS}
            classes={CALENDAR_CLASSES}
            validators={validators}
            groupResources={groupByDate}
            adjustInterval={toColumnDay}
            renderGroupHeader={renderGroupHeader}
            renderResource={renderResource}
            renderInterval={renderInterval}
            renderCell={renderCell}
            renderEvent={renderEvent}
            renderDropIndicator={renderDropIndicator}
            renderResizeIndicator={renderResizeIndicator}
            renderResizeHandler={renderResizeHandler}
            onDragEnd={handleMove}
            onResizeEnd={handleMove}
          />
        )}
      </ListResult>
    </AppointmentsCalendarProvider>
  );
}
