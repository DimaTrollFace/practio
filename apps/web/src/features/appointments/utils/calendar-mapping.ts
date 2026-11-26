import {
  checkIsBlockingTime,
  isAppointmentStatus,
  checkIsPlacementLocked,
} from '@practio/appointments';
import {
  type ClinicMoment,
  MINUTES_PER_DAY,
  parseTime,
  checkIsStartingBefore,
  checkIsTimeRangeOverlapping,
} from '@practio/dates';
import type {
  CalendarAdjustIntervalProps,
  CalendarEvent,
  CalendarInterval,
  CalendarResource,
} from '@/shared/components/calendar';
import type { ClinicSettings } from '@/entities/clinic-settings';
import { formatFullName } from '@/entities/employee';
import { formatPatientName } from '@/entities/patient';
import type { Appointment } from '../types/appointment';
import type { EmployeeSchedule } from '../types/employee-schedule';

/** One calendar column: an employee on a clinic day. */
export interface CalendarColumnData {
  /** `YYYY-MM-DD`. */
  date: string;
  employee: EmployeeSchedule['employee'];
}

export type AppointmentResource = CalendarResource<CalendarColumnData>;
export type AppointmentEvent = CalendarEvent<Appointment>;

/** The rows the calendar draws: start and end in minutes since midnight. */
export interface CalendarGrid {
  start: number;
  end: number;
  /** Minutes per row. */
  step: number;
}

/**
 * The clinic's calendar settings in the units the calendar takes, stretched by
 * whole steps to fit appointments that start before or end after them.
 */
export function toCalendarGrid({
  settings,
  appointments,
}: {
  settings: ClinicSettings;
  appointments: Appointment[];
}): CalendarGrid {
  const settingsStart = parseTime(settings.calendarStartTime);
  const settingsEnd = parseTime(settings.calendarEndTime);
  const step = settings.calendarStepMinutes;
  const settingsGrid = { start: settingsStart, end: settingsEnd, step };
  if (appointments.length === 0) return settingsGrid;

  const starts = appointments.map(({ startTime }) => parseTime(startTime));
  const ends = appointments.map(({ endTime }) => parseTime(endTime));
  const earliestStart = Math.min(...starts);
  const latestEnd = Math.max(...ends);
  const minutesBefore = Math.max(0, settingsStart - earliestStart);
  const minutesAfter = Math.max(0, latestEnd - settingsEnd);
  const stepsBefore = Math.ceil(minutesBefore / step);
  const stepsAfter = Math.ceil(minutesAfter / step);
  const start = Math.max(0, settingsStart - stepsBefore * step);
  const end = Math.min(MINUTES_PER_DAY, settingsEnd + stepsAfter * step);

  return { start, end, step };
}

/** The id of an employee's column on a day. */
export function toResourceId({
  date,
  employeeId,
}: {
  date: string;
  employeeId: string;
}): string {
  return `${date}:${employeeId}`;
}

/**
 * Creates the mapper from an employee's schedule to their columns, one per
 * day. Working slots are the day's intervals; none on a day off.
 */
export const factoryResourceAdapter =
  () =>
  ({ employee, days }: EmployeeSchedule): AppointmentResource[] => {
    const title = formatFullName(employee);

    return days.map((day): AppointmentResource => {
      const id = toResourceId({ date: day.date, employeeId: employee.id });
      const data = { date: day.date, employee };
      const workingSlots = day.intervals.map(
        (interval): CalendarInterval => ({
          date: day.date,
          start: parseTime(interval.startTime),
          end: parseTime(interval.endTime),
        }),
      );

      return { id, title, data, workingSlots };
    });
  };

/** The columns are grouped by day. */
export const groupByDate = (resource: AppointmentResource): string =>
  resource.data.date;

/** Every column sits on its own day; the grid's rows only carry the times. */
export const toColumnDay = ({
  interval,
  resource,
}: CalendarAdjustIntervalProps<CalendarColumnData>): CalendarInterval => ({
  ...interval,
  date: resource.data.date,
});

/**
 * The ids of the columns that close a day. `resources` come sorted by day: a
 * column closes its day when the next one sits on another day, or there is
 * none.
 */
export function findDayEndIds(
  resources: AppointmentResource[],
): ReadonlySet<string> {
  const dayEndIds = new Set<string>();

  resources.forEach((resource, index) => {
    const nextResource = resources.at(index + 1);
    const isLastOfDay = nextResource?.data.date !== resource.data.date;

    if (isLastOfDay) {
      dayEndIds.add(resource.id);
    }
  });

  return dayEndIds;
}

// An unknown status holds its time, so the calendar never offers a slot the
// API might refuse.
const checkIsHoldingTime = (appointment: Appointment): boolean => {
  const { status } = appointment;
  const isKnownStatus = isAppointmentStatus(status);
  if (!isKnownStatus) return true;

  return checkIsBlockingTime(status);
};

/**
 * Creates the mapper from an appointment to its calendar event, in its
 * employee's column on its day. A cancelled or no-show one frees its time, so
 * it doesn't take its cells.
 */
export const factoryEventAdapter =
  () =>
  (appointment: Appointment): AppointmentEvent => {
    const resourceId = toResourceId(appointment);
    const start = parseTime(appointment.startTime);
    const end = parseTime(appointment.endTime);
    const isTimeFree = !checkIsHoldingTime(appointment);

    return {
      id: appointment.id,
      resourceId,
      date: appointment.date,
      start,
      end,
      isTimeFree,
      data: appointment,
    };
  };

/**
 * Creates the check that keeps a column of one of the picked employees; none
 * picked keeps them all.
 */
export const factoryEmployeeFilter = ({
  employeeIds,
}: {
  employeeIds: readonly string[];
}) => {
  const pickedIds = new Set(employeeIds);
  const isAnyEmployeePicked = pickedIds.size > 0;

  return ({ data }: AppointmentResource): boolean => {
    if (!isAnyEmployeePicked) return true;

    return pickedIds.has(data.employee.id);
  };
};

/**
 * Creates the check that keeps an event whose patient's name holds `query`,
 * ignoring case; a blank query keeps them all.
 */
export const factoryPatientFilter = ({ query }: { query: string }) => {
  const needle = query.trim().toLocaleLowerCase();

  return ({ data }: AppointmentEvent): boolean => {
    if (!needle) return true;

    const name = formatPatientName(data.patient).toLocaleLowerCase();

    return name.includes(needle);
  };
};

/** Who a booking would clash with, checked in the API's order. */
export type BookingConflict = 'employee' | 'patient';

/**
 * Mirrors the API's booking check: the first event that still holds its time
 * and overlaps `interval`, in the column `resourceId` (the same employee), then
 * with the same patient. `moved` itself is skipped. Pass every event of the
 * range, also those the search hides or that have no column.
 */
export function findBookingConflict({
  events,
  moved,
  resourceId,
  interval,
}: {
  events: AppointmentEvent[];
  moved: AppointmentEvent;
  resourceId: string;
  interval: CalendarInterval;
}): BookingConflict | null {
  const clashes = events.filter((other) => {
    const isMoved = other.id === moved.id;
    if (isMoved) return false;
    if (other.isTimeFree) return false;

    const isSameDay = other.date === interval.date;
    if (!isSameDay) return false;

    return checkIsTimeRangeOverlapping(other, interval);
  });

  const isEmployeeBusy = clashes.some(
    (other) => other.resourceId === resourceId,
  );
  if (isEmployeeBusy) return 'employee';

  const isPatientBusy = clashes.some(
    (other) => other.data.patientId === moved.data.patientId,
  );
  if (isPatientBusy) return 'patient';

  return null;
}

/** True when the appointment is done or called off: it can't be moved or resized. */
export function checkIsAppointmentLocked(appointment: Appointment): boolean {
  const { status } = appointment;
  const isKnownStatus = isAppointmentStatus(status);
  if (!isKnownStatus) return false;

  return checkIsPlacementLocked(status);
}

/** True when `interval` starts before `now`: that time can't be booked or moved to. */
export function checkIsPastInterval({
  interval,
  now,
}: {
  interval: CalendarInterval;
  now: ClinicMoment;
}): boolean {
  return checkIsStartingBefore({ at: interval, now });
}
