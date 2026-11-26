import { useCallback, useMemo } from 'react';
import { useClinicSettingsQuery } from '@/entities/clinic-settings';
import {
  type DateRangeArgs,
  useAppointmentsQuery,
} from '../../../api/appointments-api';
import { useEmployeeSchedulesQuery } from '../../../api/employee-schedules-api';
import type { Appointment } from '../../../types/appointment';
import type { EmployeeSchedule } from '../../../types/employee-schedule';
import {
  type AppointmentResource,
  factoryEventAdapter,
  factoryResourceAdapter,
  toCalendarGrid,
} from '../../../utils/calendar-mapping';

const NO_SCHEDULES: EmployeeSchedule[] = [];
const NO_APPOINTMENTS: Appointment[] = [];
const toCalendarEvent = factoryEventAdapter();
const toCalendarResources = factoryResourceAdapter();

/** Days in order. `sort` is stable: the employees of a day keep the API's order. */
const compareByDate = (
  first: AppointmentResource,
  second: AppointmentResource,
): number => first.data.date.localeCompare(second.data.date);

/**
 * The range's columns and events ready for the calendar, and the clinic's
 * calendar grid, with their state combined. Nothing is filtered.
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
  const resources = useMemo(
    // flatMap gives a new array, so sorting it in place is safe.
    () => schedules.flatMap(toCalendarResources).sort(compareByDate),
    [schedules],
  );
  const events = useMemo(
    () => appointments.map(toCalendarEvent),
    [appointments],
  );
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
    resources,
    events,
    grid,
    isError,
    isRangeLoading,
    retry,
  };
}
