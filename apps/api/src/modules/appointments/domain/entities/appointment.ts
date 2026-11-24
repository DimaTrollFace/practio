import { AppointmentStatus } from '@practio/appointments';
import { type TimeRange, timeRangesOverlap } from '@practio/dates';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { CalendarDate } from '../value-objects/calendar-date';
import { ClinicTime } from '../value-objects/clinic-time';

// When an appointment takes place: on `date`, from `start` (included) to `end`
// (excluded), in the clinic's wall-clock time. It stays within one day.
export interface AppointmentTimes {
  date: CalendarDate;
  start: ClinicTime;
  end: ClinicTime;
}

// What a booking holds besides its identity. Optional details are null when
// not given.
export interface AppointmentDetails extends AppointmentTimes {
  patientId: string;
  employeeId: string;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  cancellationReason: string | null;
}

// A patient booked with an employee. No status transition rules yet: any
// status may be set.
export interface Appointment extends AppointmentDetails {
  id: string;
}

export function assertValidAppointmentTimes(times: AppointmentTimes): void {
  if (times.start >= times.end) throw new InvalidTimeRangeError();
}

// Statuses that free the time: the visit will not happen, or did not.
const FREEING_STATUSES: readonly AppointmentStatus[] = [
  AppointmentStatus.Cancelled,
  AppointmentStatus.NoShow,
];

/** Statuses that hold their time, so other bookings may not overlap them. */
export const BLOCKING_STATUSES: readonly AppointmentStatus[] = Object.values(
  AppointmentStatus,
).filter((status) => !FREEING_STATUSES.includes(status));

export function blocksTime(status: AppointmentStatus): boolean {
  return BLOCKING_STATUSES.includes(status);
}

// Appointments that only touch (10–11 and 11–12) do not overlap.
export function appointmentsOverlap(
  a: AppointmentTimes,
  b: AppointmentTimes,
): boolean {
  return a.date === b.date && timeRangesOverlap(a, b);
}

// True when the times lie within the working intervals of their date.
// Intervals that touch count as one (09–13 and 13–18 cover 12–14).
export function fitsWorkingHours(
  times: AppointmentTimes,
  intervals: readonly TimeRange[],
): boolean {
  return mergeTouching(intervals).some(
    (interval) => interval.start <= times.start && times.end <= interval.end,
  );
}

function mergeTouching(intervals: readonly TimeRange[]): TimeRange[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: TimeRange[] = [];
  for (const { start, end } of sorted) {
    const last = merged.at(-1);
    if (last && start <= last.end) {
      last.end = Math.max(last.end, end);
    } else {
      merged.push({ start, end });
    }
  }

  return merged;
}
