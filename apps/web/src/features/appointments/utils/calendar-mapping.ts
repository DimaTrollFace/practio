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
import { isRole, type Role } from '@practio/permissions';
import { sortBy } from 'lodash';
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
 * One column per day and employee: days in order, the employees of a day in
 * the API's order. Working slots are the day's intervals; none on a day off.
 */
export function toCalendarResources(
  schedules: EmployeeSchedule[],
): AppointmentResource[] {
  const resources = schedules.flatMap(({ employee, days }) =>
    days.map(
      (day): AppointmentResource => ({
        id: toResourceId({ date: day.date, employeeId: employee.id }),
        title: formatFullName(employee),
        data: { date: day.date, employee },
        workingSlots: day.intervals.map(
          (interval): CalendarInterval => ({
            date: day.date,
            start: parseTime(interval.startTime),
            end: parseTime(interval.endTime),
          }),
        ),
      }),
    ),
  );

  // sortBy is stable, so employees keep the API's order within a day.
  return sortBy(resources, (resource) => resource.data.date);
}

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
 * The ids of the columns that close a day. `resources` come sorted by day, as
 * `toCalendarResources` gives them: a column closes its day when the next one
 * sits on another day, or there is none.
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
 * The appointments that have a column to sit in; the rest are left out. A
 * cancelled or no-show one frees its time, so it doesn't take its cells.
 */
export function toCalendarEvents({
  appointments,
  resources,
}: {
  appointments: Appointment[];
  resources: AppointmentResource[];
}): AppointmentEvent[] {
  const resourceIds = new Set(resources.map((resource) => resource.id));

  return appointments.flatMap((appointment) => {
    const resourceId = toResourceId(appointment);

    if (!resourceIds.has(resourceId)) {
      return [];
    }

    const isTimeFree = !checkIsHoldingTime(appointment);

    return [
      {
        id: appointment.id,
        resourceId,
        date: appointment.date,
        start: parseTime(appointment.startTime),
        end: parseTime(appointment.endTime),
        isTimeFree,
        data: appointment,
      },
    ];
  });
}

/** The schedules of employees with one of `roles`; no roles keeps them all. */
export function filterByRoles({
  schedules,
  roles,
}: {
  schedules: EmployeeSchedule[];
  roles: readonly Role[];
}): EmployeeSchedule[] {
  if (roles.length === 0) {
    return schedules;
  }

  return schedules.filter(({ employee }) => {
    const { role } = employee;
    const isKnownRole = isRole(role);
    if (!isKnownRole) return false;

    return roles.includes(role);
  });
}

/** The appointments whose patient's name holds `query`, ignoring case. */
export function filterByPatient({
  appointments,
  query,
}: {
  appointments: Appointment[];
  query: string;
}): Appointment[] {
  const needle = query.trim().toLocaleLowerCase();

  if (!needle) {
    return appointments;
  }

  return appointments.filter((appointment) =>
    formatPatientName(appointment.patient).toLocaleLowerCase().includes(needle),
  );
}

/** Who a booking would clash with, checked in the API's order. */
export type BookingConflict = 'employee' | 'patient';

/**
 * Mirrors the API's booking check: the first appointment that still holds its
 * time and overlaps `interval` on `date`, with the same employee, then with the
 * same patient. `moved` itself is skipped. Pass every appointment of the
 * range, also those the search hides or that have no column.
 */
export function findBookingConflict({
  appointments,
  moved,
  target,
}: {
  appointments: Appointment[];
  moved: Appointment;
  target: { date: string; employeeId: string; interval: CalendarInterval };
}): BookingConflict | null {
  const clashes = appointments.filter((other) => {
    const isMoved = other.id === moved.id;
    if (isMoved) return false;

    const isSameDay = other.date === target.date;
    if (!isSameDay) return false;

    const isHoldingTime = checkIsHoldingTime(other);
    if (!isHoldingTime) return false;

    const otherTime = {
      start: parseTime(other.startTime),
      end: parseTime(other.endTime),
    };

    return checkIsTimeRangeOverlapping(otherTime, target.interval);
  });

  const isEmployeeBusy = clashes.some(
    (other) => other.employeeId === target.employeeId,
  );
  if (isEmployeeBusy) return 'employee';

  const isPatientBusy = clashes.some(
    (other) => other.patientId === moved.patientId,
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
