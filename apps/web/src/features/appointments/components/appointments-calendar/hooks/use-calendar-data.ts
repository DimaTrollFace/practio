import { useCallback } from 'react';
import {
  type DateRangeArgs,
  useAppointmentsQuery,
} from '../../../api/appointments-api';
import { useEmployeeSchedulesQuery } from '../../../api/employee-schedules-api';
import type { Appointment } from '../../../types/appointment';
import type { EmployeeSchedule } from '../../../types/employee-schedule';

const NO_SCHEDULES: EmployeeSchedule[] = [];
const NO_APPOINTMENTS: Appointment[] = [];

/** The range's schedules and appointments, with their state combined. */
export function useCalendarData(range: DateRangeArgs) {
  const schedulesQuery = useEmployeeSchedulesQuery(range);
  const appointmentsQuery = useAppointmentsQuery(range);

  const retry = useCallback(() => {
    if (schedulesQuery.isError) {
      schedulesQuery.refetch();
    }
    if (appointmentsQuery.isError) {
      appointmentsQuery.refetch();
    }
  }, [schedulesQuery, appointmentsQuery]);

  const schedules = schedulesQuery.data ?? NO_SCHEDULES;
  const appointments = appointmentsQuery.data ?? NO_APPOINTMENTS;
  const isError = schedulesQuery.isError || appointmentsQuery.isError;
  const isLoading = schedulesQuery.isLoading || appointmentsQuery.isLoading;

  // Only a range with no data yet counts. A background refetch, such as the
  // one after a move saves, keeps the calendar without the loader.
  const isSchedulesFetching =
    schedulesQuery.isFetching && !schedulesQuery.currentData;
  const isAppointmentsFetching =
    appointmentsQuery.isFetching && !appointmentsQuery.currentData;
  const isFetching = isSchedulesFetching || isAppointmentsFetching;

  return {
    schedules,
    appointments,
    isError,
    isLoading,
    isFetching,
    retry,
  };
}
