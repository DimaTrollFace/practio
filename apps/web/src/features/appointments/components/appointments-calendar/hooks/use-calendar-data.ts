import { useCallback, useMemo } from 'react';
import { useClinicSettingsQuery } from '@/entities/clinic-settings';
import {
  type DateRangeArgs,
  useAppointmentsQuery,
} from '../../../api/appointments-api';
import { useEmployeeSchedulesQuery } from '../../../api/employee-schedules-api';
import type { Appointment } from '../../../types/appointment';
import type { EmployeeSchedule } from '../../../types/employee-schedule';
import { toCalendarGrid } from '../../../utils/calendar-mapping';

const NO_SCHEDULES: EmployeeSchedule[] = [];
const NO_APPOINTMENTS: Appointment[] = [];

/**
 * The range's schedules and appointments and the clinic's calendar grid, with
 * their state combined.
 */
export function useCalendarData(range: DateRangeArgs) {
  const schedulesQuery = useEmployeeSchedulesQuery(range);
  const appointmentsQuery = useAppointmentsQuery(range);
  const settingsQuery = useClinicSettingsQuery();
  const { isError: isSchedulesError, refetch: refetchSchedules } =
    schedulesQuery;
  const { isError: isAppointmentsError, refetch: refetchAppointments } =
    appointmentsQuery;
  const { isError: isSettingsError, refetch: refetchSettings } = settingsQuery;

  // Reloads only what failed.
  const retry = useCallback(() => {
    if (isSchedulesError) {
      refetchSchedules();
    }
    if (isAppointmentsError) {
      refetchAppointments();
    }
    if (isSettingsError) {
      refetchSettings();
    }
  }, [
    isSchedulesError,
    refetchSchedules,
    isAppointmentsError,
    refetchAppointments,
    isSettingsError,
    refetchSettings,
  ]);

  const schedules = schedulesQuery.data ?? NO_SCHEDULES;
  const appointments = appointmentsQuery.data ?? NO_APPOINTMENTS;
  const settings = settingsQuery.data;
  // null until the settings load: the grid's rows come from them. The week's
  // appointments outside the clinic hours stretch it, so none falls off.
  const grid = useMemo(() => {
    if (!settings) return null;

    return toCalendarGrid({ settings, appointments });
  }, [settings, appointments]);
  const isError = isSchedulesError || isAppointmentsError || isSettingsError;

  // Only a range with no data yet counts: the first load and a week switch.
  // A background refetch, such as the one after a move saves, keeps the
  // calendar on screen without the loader.
  const isSchedulesLoading =
    schedulesQuery.isFetching && !schedulesQuery.currentData;
  const isAppointmentsLoading =
    appointmentsQuery.isFetching && !appointmentsQuery.currentData;
  // The settings are usually cached already by the app's providers.
  const isSettingsLoading =
    settingsQuery.isFetching && !settingsQuery.currentData;
  const isRangeLoading =
    isSchedulesLoading || isAppointmentsLoading || isSettingsLoading;

  return {
    schedules,
    appointments,
    grid,
    isError,
    isRangeLoading,
    retry,
  };
}
