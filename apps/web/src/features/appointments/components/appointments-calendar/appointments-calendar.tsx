import { type ClinicMoment, parseTime } from '@practio/dates';
import { Permission } from '@practio/permissions';
import { useCallback, useDeferredValue, useMemo } from 'react';
import {
  Calendar,
  type CalendarAdjustIntervalProps,
  type CalendarDragEndProps,
  type CalendarInterval,
  type CalendarResizeEndProps,
  type CalendarValidatorProps,
  type CalendarValidators,
  defaultValidateCanDrop,
  defaultValidateCellAvailable,
  defaultValidResize,
} from '@/shared/components/calendar';
import {
  ListResult,
  type ListResultProps,
} from '@/shared/components/list-result';
import { useListStateContext } from '@/shared/hooks/list-state';
import { useDayjs } from '@/shared/i18n';
import { useHasPermission } from '@/entities/session';
import { useAppointmentsQuery } from '../../api/appointments-api';
import { useEmployeeSchedulesQuery } from '../../api/employee-schedules-api';
import { useAppointmentMove } from '../../hooks/use-appointment-move';
import { useCalendarWeek } from '../../hooks/use-calendar-week';
import type { Appointment } from '../../types/appointment';
import type { EmployeeSchedule } from '../../types/employee-schedule';
import type { CalendarFilters } from '../../utils/calendar-params';
import {
  type AppointmentResource,
  type CalendarColumnData,
  filterByPatient,
  filterByRoles,
  findBookingConflict,
  isAppointmentLocked,
  isPastInterval,
  toCalendarEvents,
  toCalendarResources,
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
import styles from './appointments-calendar.module.scss';

const GRID_START = parseTime('08:00');
const GRID_END = parseTime('20:00');
const INTERVAL_DIMENSIONS = { width: 64, height: 48 };
// Narrower columns can't fit a name; the calendar scrolls sideways instead.
const MIN_COLUMN_WIDTH = 200;

const CALENDAR_CLASSES = { resource: styles.resource };

const NO_SCHEDULES: EmployeeSchedule[] = [];
const NO_APPOINTMENTS: Appointment[] = [];

type Validator = CalendarValidatorProps<Appointment, CalendarColumnData>;

const byDate = (resource: AppointmentResource) => resource.data.date;

// The columns come sorted by day: a column closes its day when the next one
// sits on another day, or there is none.
const toDayEndIds = (resources: AppointmentResource[]) =>
  new Set(
    resources
      .filter(
        (resource, index) =>
          resources[index + 1]?.data.date !== resource.data.date,
      )
      .map((resource) => resource.id),
  );

// Every column sits on its own day; the grid's rows only carry the times.
const toColumnDay = ({
  interval,
  resource,
}: CalendarAdjustIntervalProps<CalendarColumnData>) => ({
  ...interval,
  date: resource.data.date,
});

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
  const can = useHasPermission();
  const canWrite = can(Permission.CalendarWrite);
  const toDayjs = useDayjs();
  // Read when the week changes, not on a timer: a slot that passes while the
  // page stays open is still offered until the next week switch or reload.
  const now = useMemo((): ClinicMoment => {
    const moment = toDayjs();

    return {
      date: moment.format('YYYY-MM-DD'),
      minutes: moment.hour() * 60 + moment.minute(),
    };
  }, [toDayjs, week.from]);

  const range = useMemo(
    () => ({ from: week.from, to: week.to }),
    [week.from, week.to],
  );
  const schedulesQuery = useEmployeeSchedulesQuery(range);
  const appointmentsQuery = useAppointmentsQuery(range);
  const moveAppointment = useAppointmentMove(range);

  const schedules = schedulesQuery.data ?? NO_SCHEDULES;
  const appointments = appointmentsQuery.data ?? NO_APPOINTMENTS;
  const query = useDeferredValue(search);

  const resources = useMemo(
    () => toCalendarResources(filterByRoles({ schedules, roles })),
    [schedules, roles],
  );
  const dayEndIds = useMemo(() => toDayEndIds(resources), [resources]);
  const events = useMemo(
    () =>
      toCalendarEvents({
        appointments: filterByPatient({ appointments, query }),
        resources,
      }),
    [appointments, query, resources],
  );
  // Clashes count every appointment, also those the search hides or that
  // have no column, as the API does.
  const isFree = useCallback(
    ({ event, toInterval, toResource }: Validator) =>
      findBookingConflict({
        appointments,
        moved: event.data,
        target: {
          date: toResource.data.date,
          employeeId: toResource.data.employee.id,
          interval: toInterval,
        },
      }) === null,
    [appointments],
  );
  const isFuture = useCallback(
    (interval: CalendarInterval) => !isPastInterval({ interval, now }),
    [now],
  );
  const validators = useMemo((): Partial<
    CalendarValidators<Appointment, CalendarColumnData>
  > => {
    const canChange = ({ event }: Validator) =>
      canWrite && !isAppointmentLocked(event.data) && isFuture(event);

    return {
      canDrag: canChange,
      canResize: canChange,
      canDrop: (props) =>
        defaultValidateCanDrop(props) &&
        isFuture(props.toInterval) &&
        isFree(props),
      validResize: (props) =>
        defaultValidResize(props) &&
        isFuture(props.toInterval) &&
        isFree(props),
      cellAvailable: (props) =>
        defaultValidateCellAvailable(props) && isFuture(props.interval),
    };
  }, [canWrite, isFree, isFuture]);

  const handleMove = useCallback(
    ({
      event,
      interval,
      resource,
    }:
      | CalendarDragEndProps<Appointment, CalendarColumnData>
      | CalendarResizeEndProps<Appointment, CalendarColumnData>) => {
      moveAppointment({
        appointmentId: event.id,
        employeeId: resource.data.employee.id,
        interval,
      });
    },
    [moveAppointment],
  );

  const retry = useCallback(() => {
    if (schedulesQuery.isError) schedulesQuery.refetch();
    if (appointmentsQuery.isError) appointmentsQuery.refetch();
  }, [schedulesQuery, appointmentsQuery]);

  const isError = schedulesQuery.isError || appointmentsQuery.isError;
  const isLoading = schedulesQuery.isLoading || appointmentsQuery.isLoading;
  // Only a week with no data yet shows the loader. A background refetch, such
  // as the one after a move saves, keeps the calendar without the overlay.
  const isFetching =
    (schedulesQuery.isFetching && !schedulesQuery.currentData) ||
    (appointmentsQuery.isFetching && !appointmentsQuery.currentData);

  return (
    <AppointmentsCalendarProvider
      canWrite={canWrite}
      today={now.date}
      dayEndIds={dayEndIds}
    >
      <ListResult
        data-testid="appointments-calendar"
        {...props}
        isEmpty={!isLoading && resources.length === 0}
        isLoading={isFetching}
        isError={isError}
        onRetry={retry}
      >
        {resources.length > 0 && (
          <Calendar<Appointment, CalendarColumnData>
            style={{
              minWidth:
                INTERVAL_DIMENSIONS.width + resources.length * MIN_COLUMN_WIDTH,
            }}
            start={GRID_START}
            end={GRID_END}
            date={week.from}
            events={events}
            resources={resources}
            intervalDimensions={INTERVAL_DIMENSIONS}
            classes={CALENDAR_CLASSES}
            validators={validators}
            groupResources={byDate}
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
