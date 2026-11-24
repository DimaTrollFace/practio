import { AppointmentStatus } from '@practio/appointments';
import { parseTime, timeRangesOverlap } from '@practio/dates';
import { sortBy } from 'lodash';
import type {
  CalendarEvent,
  CalendarInterval,
  CalendarResource,
} from '@/shared/components/calendar';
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

/** The appointments that have a column to sit in; the rest are left out. */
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

    return [
      {
        id: appointment.id,
        resourceId,
        date: appointment.date,
        start: parseTime(appointment.startTime),
        end: parseTime(appointment.endTime),
        data: appointment,
      },
    ];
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

// Statuses that free the time: another appointment may take it.
const FREEING_STATUSES = new Set<string>([
  AppointmentStatus.Cancelled,
  AppointmentStatus.NoShow,
]);

/**
 * True when `interval` in the column `resourceId` overlaps another appointment
 * there that still holds its time. The moved appointment itself is skipped.
 */
export function hasOverlap({
  events,
  eventId,
  resourceId,
  interval,
}: {
  events: AppointmentEvent[];
  eventId: string;
  resourceId: string;
  interval: CalendarInterval;
}): boolean {
  return events.some(
    (other) =>
      other.id !== eventId &&
      other.resourceId === resourceId &&
      !FREEING_STATUSES.has(other.data.status) &&
      timeRangesOverlap(other, interval),
  );
}

// Statuses after which an appointment stays where it is.
const LOCKED_STATUSES = new Set<string>([
  ...FREEING_STATUSES,
  AppointmentStatus.Completed,
]);

/** True when the appointment is done or called off: it can't be moved or resized. */
export function isAppointmentLocked(appointment: Appointment): boolean {
  return LOCKED_STATUSES.has(appointment.status);
}

/** A moment on the clinic's clocks. */
export interface ClinicNow {
  /** `YYYY-MM-DD`. */
  date: string;
  /** Minutes since midnight. */
  minutes: number;
}

/** True when `interval` starts before `now`: that time can't be booked or moved to. */
export function isPastInterval({
  interval,
  now,
}: {
  interval: CalendarInterval;
  now: ClinicNow;
}): boolean {
  // `YYYY-MM-DD` strings compare in calendar order.
  if (interval.date !== now.date) return interval.date < now.date;

  return interval.start < now.minutes;
}
