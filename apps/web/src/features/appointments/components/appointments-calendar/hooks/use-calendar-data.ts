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
  const { isError: isSchedulesError, refetch: refetchSchedules } =
    schedulesQuery;
  const { isError: isAppointmentsError, refetch: refetchAppointments } =
    appointmentsQuery;

  // Reloads only what failed.
  const retry = useCallback(() => {
    if (isSchedulesError) {
      refetchSchedules();
    }
    if (isAppointmentsError) {
      refetchAppointments();
    }
  }, [
    isSchedulesError,
    refetchSchedules,
    isAppointmentsError,
    refetchAppointments,
  ]);

  const schedules = schedulesQuery.data ?? NO_SCHEDULES;
  const appointments = appointmentsQuery.data ?? NO_APPOINTMENTS;
  const isError = isSchedulesError || isAppointmentsError;

  // Only a range with no data yet counts: the first load and a week switch.
  // A background refetch, such as the one after a move saves, keeps the
  // calendar on screen without the loader.
  const isSchedulesLoading =
    schedulesQuery.isFetching && !schedulesQuery.currentData;
  const isAppointmentsLoading =
    appointmentsQuery.isFetching && !appointmentsQuery.currentData;
  const isRangeLoading = isSchedulesLoading || isAppointmentsLoading;

  return {
    schedules,
    appointments,
    isError,
    isRangeLoading,
    retry,
  };
}
