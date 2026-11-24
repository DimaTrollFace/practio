import { formatTime, parseTime } from '@practio/dates';
import { Permission } from '@practio/permissions';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  Calendar,
  type CalendarAdjustIntervalProps,
  type CalendarDragEndProps,
  type CalendarRenderCellProps,
  type CalendarRenderEventProps,
  type CalendarRenderGroupHeaderProps,
  type CalendarResizeEndProps,
  type CalendarValidatorProps,
  type CalendarValidators,
  defaultValidateCanDrop,
  defaultValidResize,
} from '@/shared/components/calendar';
import {
  ListResult,
  type ListResultProps,
} from '@/shared/components/list-result';
import type { Week } from '@/shared/hooks/use-week';
import { useDayjs, useToday } from '@/shared/i18n';
import { useHasPermission } from '@/entities/session';
import { useAppointmentsQuery } from '../../api/appointments-api';
import { useEmployeeSchedulesQuery } from '../../api/employee-schedules-api';
import { useAppointmentMove } from '../../hooks/use-appointment-move';
import type { Appointment } from '../../types/appointment';
import type { EmployeeSchedule } from '../../types/employee-schedule';
import type { AppointmentPrefill } from '../../utils/appointment-input';
import {
  type AppointmentResource,
  type CalendarColumnData,
  filterByPatient,
  hasOverlap,
  toCalendarEvents,
  toCalendarResources,
} from '../../utils/calendar-mapping';
import { AppointmentFormDialog } from '../appointment-form-dialog';
import { AppointmentCell } from './appointment-cell';
import { AppointmentEvent } from './appointment-event';
import { CalendarDayHeader } from './calendar-day-header';

const GRID_START = parseTime('08:00');
const GRID_END = parseTime('20:00');
const INTERVAL_DIMENSIONS = { width: 64, height: 48 };
// Narrower columns can't fit a name; the calendar scrolls sideways instead.
const MIN_COLUMN_WIDTH = 120;

const NO_SCHEDULES: EmployeeSchedule[] = [];
const NO_APPOINTMENTS: Appointment[] = [];

type Validator = CalendarValidatorProps<Appointment, CalendarColumnData>;

const byDate = (resource: AppointmentResource) => resource.data.date;

// Every column sits on its own day; the grid's rows only carry the times.
const toColumnDay = ({
  interval,
  resource,
}: CalendarAdjustIntervalProps<CalendarColumnData>) => ({
  ...interval,
  date: resource.data.date,
});

/** What the appointment dialog opens with: an appointment, or a new one's prefill. */
type DialogState = { appointmentId?: string; prefill?: AppointmentPrefill };

/** Any `ListResult` props but its state; they go to the scrolling root. */
export type AppointmentsCalendarProps = Omit<
  ListResultProps,
  'children' | 'isEmpty' | 'isLoading' | 'isError' | 'onRetry'
> & {
  week: Week;
  /** Shows only the appointments whose patient's name holds it. */
  search: string;
};

/**
 * The week's appointments: a group of columns per day, a column per employee,
 * shaded outside their working hours. With write access a free working cell
 * books an appointment, and appointments can be dragged and resized.
 */
export function AppointmentsCalendar({
  week,
  search,
  ...rest
}: AppointmentsCalendarProps) {
  const can = useHasPermission();
  const canWrite = can(Permission.CalendarWrite);
  const toDayjs = useDayjs();
  const today = toDayjs(useToday()).format('YYYY-MM-DD');
  const [dialog, setDialog] = useState<DialogState | null>(null);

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

  const resources = useMemo(() => toCalendarResources(schedules), [schedules]);
  const events = useMemo(
    () =>
      toCalendarEvents({
        appointments: filterByPatient({ appointments, query }),
        resources,
      }),
    [appointments, query, resources],
  );
  // Overlaps count every appointment, also those the search hides.
  const allEvents = useMemo(
    () => toCalendarEvents({ appointments, resources }),
    [appointments, resources],
  );

  const isFree = useCallback(
    ({ event, toInterval, toResource }: Validator) =>
      !hasOverlap({
        events: allEvents,
        eventId: event.id,
        resourceId: toResource.id,
        interval: toInterval,
      }),
    [allEvents],
  );
  const validators = useMemo(
    (): Partial<CalendarValidators<Appointment, CalendarColumnData>> => ({
      canDrag: () => canWrite,
      canResize: () => canWrite,
      canDrop: (props) => defaultValidateCanDrop(props) && isFree(props),
      validResize: (props) => defaultValidResize(props) && isFree(props),
    }),
    [canWrite, isFree],
  );

  const handleMove = useCallback(
    ({
      event,
      interval,
      resource,
    }:
      | CalendarDragEndProps<Appointment, CalendarColumnData>
      | CalendarResizeEndProps<Appointment, CalendarColumnData>) => {
      void moveAppointment({
        appointmentId: event.id,
        employeeId: resource.data.employee.id,
        interval,
      });
    },
    [moveAppointment],
  );

  const handleOpen = useCallback(
    (appointmentId: string) => setDialog({ appointmentId }),
    [],
  );
  const handleCreate = useCallback(
    ({
      resource,
      interval,
    }: CalendarRenderCellProps<Appointment, CalendarColumnData>) =>
      setDialog({
        prefill: {
          employeeId: resource.data.employee.id,
          date: resource.data.date,
          startTime: formatTime(interval.start),
          endTime: formatTime(interval.end),
        },
      }),
    [],
  );
  const handleClose = useCallback(() => setDialog(null), []);

  const renderEvent = useCallback(
    (props: CalendarRenderEventProps<Appointment>) => (
      <AppointmentEvent {...props} onOpen={handleOpen} />
    ),
    [handleOpen],
  );
  const renderCell = useCallback(
    (props: CalendarRenderCellProps<Appointment, CalendarColumnData>) => (
      <AppointmentCell
        {...props}
        onCreate={canWrite ? handleCreate : undefined}
      />
    ),
    [canWrite, handleCreate],
  );
  const renderGroupHeader = useCallback(
    ({ group }: CalendarRenderGroupHeaderProps<CalendarColumnData>) => (
      <CalendarDayHeader date={group} isToday={group === today} />
    ),
    [today],
  );

  const retry = useCallback(() => {
    if (schedulesQuery.isError) void schedulesQuery.refetch();
    if (appointmentsQuery.isError) void appointmentsQuery.refetch();
  }, [schedulesQuery, appointmentsQuery]);

  const isError = schedulesQuery.isError || appointmentsQuery.isError;
  const isLoading = schedulesQuery.isLoading || appointmentsQuery.isLoading;
  // Only a week with no data yet shows the loader. A background refetch, such
  // as the one after a move saves, keeps the calendar without the overlay.
  const isFetching =
    (schedulesQuery.isFetching && !schedulesQuery.currentData) ||
    (appointmentsQuery.isFetching && !appointmentsQuery.currentData);

  return (
    <>
      <ListResult
        data-testid="appointments-calendar"
        {...rest}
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
            validators={validators}
            groupResources={byDate}
            renderGroupHeader={renderGroupHeader}
            adjustInterval={toColumnDay}
            renderEvent={renderEvent}
            renderCell={renderCell}
            onDragEnd={handleMove}
            onResizeEnd={handleMove}
          />
        )}
      </ListResult>
      {dialog && <AppointmentFormDialog {...dialog} onClose={handleClose} />}
    </>
  );
}
