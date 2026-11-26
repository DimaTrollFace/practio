import { AppointmentStatus, checkIsBlockingTime } from '@practio/appointments';
import {
  calendarDatesBetween,
  daysBetween,
  isoDayOfWeek,
  parseTime,
} from '@practio/dates';
import { Role } from '@practio/permissions';
import {
  type AppointmentDetails,
  checkIsAppointmentOverlapping,
} from '../../modules/appointments/domain/entities/appointment';
import {
  resolveWorkingDays,
  type WorkingDay,
} from '../../modules/schedules/domain/entities/working-day';
import { type ClinicNow, shiftDate } from './clinic-now';
import type { DemoOverride, DemoWeeklySlot } from './demo-schedules';
import { createRandomTools, type RandomTools } from './random';

/** One employee who takes appointments, with their hours. */
export interface DemoStaffMember {
  employeeId: string;
  role: Role;
  weeklySlots: DemoWeeklySlot[];
  overrides: DemoOverride[];
}

export interface GenerateDemoAppointmentsInput {
  staff: DemoStaffMember[];
  /** In a stable order: the same order gives the same bookings. */
  patientIds: string[];
  now: ClinicNow;
}

// Twelve weeks back, so a dashboard period and the one before it both have
// data; three weeks ahead, so the calendar has upcoming bookings.
const DAYS_BACK = 12 * 7;
const DAYS_AHEAD = 3 * 7;

const APPOINTMENTS_RANDOM_SEED = 20261128;
const STEP_MINUTES = 30;
const LONG_VISIT_MINUTES = 60;
const LONG_VISIT_SHARE = 0.3;
// Tries to find a patient who is free at the time before leaving it empty.
const PATIENT_PICK_TRIES = 5;

// How full a day is, by how far it lies from today: the past is mostly
// booked, the further future less so.
const PAST_FILL = 0.7;
const NEXT_WEEK_FILL = 0.5;
const LATER_FILL = 0.2;
const NEXT_WEEK_DAYS = 7;

// Busier late mornings and late afternoons, so the busiest times chart has a
// shape. Keys are the starting hour; other hours use 1.
const HOUR_WEIGHTS: Record<number, number> = {
  8: 0.6,
  9: 0.8,
  10: 1.15,
  11: 1.2,
  13: 0.8,
  14: 0.75,
  16: 1.1,
  17: 1.05,
  18: 0.7,
};
// ISO day of the week: Monday is 1.
const WEEKDAY_WEIGHTS: Record<number, number> = {
  1: 1.1,
  2: 1,
  3: 0.95,
  4: 1,
  5: 0.85,
  6: 0.75,
};
const MAX_FILL = 0.95;

const DOCTOR_REASONS = [
  'Annual check-up',
  'Follow-up visit',
  'Blood pressure review',
  'Persistent cough',
  'Back pain',
  'Test results review',
  'Headaches',
  'Skin rash',
  'Prescription renewal',
  'Sore throat',
];
const NURSE_REASONS = [
  'Blood test',
  'Vaccination',
  'Dressing change',
  'Blood pressure check',
  'ECG',
  'Injection',
  'Weight and height check',
];
const NOTES = [
  'Bring previous test results.',
  'First visit to the clinic.',
  'Asked for a female specialist next time.',
  'Fasting since the evening before.',
  'Interpreter may be needed.',
];
const NOTES_SHARE = 0.1;
const CANCELLATION_REASONS = [
  'Patient is unwell',
  'Rescheduled by the patient',
  'Doctor unavailable',
  'Travel',
  'Work commitment',
];

/**
 * Appointments for the demo staff around `now`. The same input gives the same
 * bookings. Every booking lies within its employee's working hours, and no
 * booking that holds time overlaps another of the same employee or patient.
 */
export function generateDemoAppointments({
  staff,
  patientIds,
  now,
}: GenerateDemoAppointmentsInput): AppointmentDetails[] {
  const tools = createRandomTools(APPOINTMENTS_RANDOM_SEED);
  const from = shiftDate({ date: now.date, days: -DAYS_BACK });
  const to = shiftDate({ date: now.date, days: DAYS_AHEAD });
  const dates = calendarDatesBetween({ from, to });
  // Each member's working days, one per date, in the order of `dates`.
  const schedules = staff.map((member) => ({
    member,
    workingDays: resolveStaffWorkingDays({ member, dates }),
  }));
  const result: AppointmentDetails[] = [];

  for (const [dateIndex, date] of dates.entries()) {
    // Bookings of this date, so a patient is never booked twice at once.
    const booked: AppointmentDetails[] = [];

    for (const { member, workingDays } of schedules) {
      const workingDay = workingDays[dateIndex];

      for (const interval of workingDay.intervals) {
        const created = fillInterval({
          tools,
          member,
          date,
          interval,
          now,
          patientIds,
          booked,
        });
        booked.push(...created);
      }
    }

    result.push(...booked);
  }

  return result;
}

interface ResolveStaffWorkingDaysInput {
  member: DemoStaffMember;
  dates: string[];
}

// Uses the schedules module's own rules, so overrides apply as in the app.
function resolveStaffWorkingDays({
  member,
  dates,
}: ResolveStaffWorkingDaysInput): WorkingDay[] {
  const slots = member.weeklySlots.map((slot, index) => ({
    id: `demo-slot-${index}`,
    employeeId: member.employeeId,
    dayOfWeek: slot.dayOfWeek,
    start: parseTime(slot.start),
    end: parseTime(slot.end),
  }));
  const overrides = member.overrides.map((override, index) => ({
    id: `demo-override-${index}`,
    employeeId: member.employeeId,
    date: override.date,
    start: parseTime(override.start),
    end: parseTime(override.end),
  }));

  return resolveWorkingDays({ dates, slots, overrides });
}

interface FillIntervalInput {
  tools: RandomTools;
  member: DemoStaffMember;
  date: string;
  interval: { start: number; end: number };
  now: ClinicNow;
  patientIds: string[];
  /** This date's bookings so far, of every employee. */
  booked: AppointmentDetails[];
}

// Walks the interval in steps and books some of them. Each booking starts
// where the previous one ended, so one employee's bookings never overlap.
function fillInterval({
  tools,
  member,
  date,
  interval,
  now,
  patientIds,
  booked,
}: FillIntervalInput): AppointmentDetails[] {
  const created: AppointmentDetails[] = [];
  let start = interval.start;

  while (start + STEP_MINUTES <= interval.end) {
    const fill = readFill({ date, start, now });
    const isBooked = tools.checkIsChosen(fill);
    if (!isBooked) {
      start += STEP_MINUTES;
      continue;
    }

    const isLongFitting = start + LONG_VISIT_MINUTES <= interval.end;
    const isLong = isLongFitting && tools.checkIsChosen(LONG_VISIT_SHARE);
    const length = isLong ? LONG_VISIT_MINUTES : STEP_MINUTES;
    const end = start + length;
    const status = pickStatus({ tools, date, start, end, now });
    const times = { date, start, end };
    const patientId = pickFreePatient({
      tools,
      patientIds,
      times,
      status,
      booked: [...booked, ...created],
    });
    if (!patientId) {
      start = end;
      continue;
    }

    const { reason, notes, cancellationReason } = pickTexts({
      tools,
      role: member.role,
      status,
    });
    const employeeId = member.employeeId;
    created.push({
      date,
      start,
      end,
      patientId,
      employeeId,
      status,
      reason,
      notes,
      cancellationReason,
    });
    start = end;
  }

  return created;
}

interface ReadFillInput {
  date: string;
  start: number;
  now: ClinicNow;
}

/** The chance that a step is booked. */
function readFill({ date, start, now }: ReadFillInput): number {
  const daysFromToday = daysBetween({ from: now.date, to: date });
  const base = readBaseFill(daysFromToday);
  const hour = Math.floor(start / 60);
  const hourWeight = HOUR_WEIGHTS[hour] ?? 1;
  const weekdayWeight = WEEKDAY_WEIGHTS[isoDayOfWeek(date)] ?? 1;
  const fill = base * hourWeight * weekdayWeight;

  return Math.min(fill, MAX_FILL);
}

function readBaseFill(daysFromToday: number): number {
  if (daysFromToday <= 0) return PAST_FILL;
  if (daysFromToday <= NEXT_WEEK_DAYS) return NEXT_WEEK_FILL;

  return LATER_FILL;
}

interface PickStatusInput {
  tools: RandomTools;
  date: string;
  start: number;
  end: number;
  now: ClinicNow;
}

// Past visits are finished, one under way has arrived, later ones wait.
function pickStatus({
  tools,
  date,
  start,
  end,
  now,
}: PickStatusInput): AppointmentStatus {
  const nowMinutes = parseTime(now.time);
  const daysFromToday = daysBetween({ from: now.date, to: date });
  const isToday = daysFromToday === 0;
  const isEndedToday = isToday && end <= nowMinutes;
  const isPast = daysFromToday < 0 || isEndedToday;
  const isUnderWay = isToday && start <= nowMinutes && nowMinutes < end;
  const roll = tools.random();

  if (isPast) return pickPastStatus(roll);
  if (isUnderWay) return AppointmentStatus.Arrived;

  const isNextWeek = daysFromToday <= NEXT_WEEK_DAYS;
  if (isNextWeek) return pickNearStatus(roll);

  return pickLaterStatus(roll);
}

// About 80% completed, 12% cancelled, 8% no-show.
function pickPastStatus(roll: number): AppointmentStatus {
  if (roll < 0.8) return AppointmentStatus.Completed;
  if (roll < 0.92) return AppointmentStatus.Cancelled;

  return AppointmentStatus.NoShow;
}

// Close dates are mostly confirmed.
function pickNearStatus(roll: number): AppointmentStatus {
  if (roll < 0.07) return AppointmentStatus.Cancelled;
  if (roll < 0.6) return AppointmentStatus.Confirmed;

  return AppointmentStatus.Scheduled;
}

// Later dates are mostly not confirmed yet.
function pickLaterStatus(roll: number): AppointmentStatus {
  if (roll < 0.05) return AppointmentStatus.Cancelled;
  if (roll < 0.15) return AppointmentStatus.Confirmed;

  return AppointmentStatus.Scheduled;
}

interface PickFreePatientInput {
  tools: RandomTools;
  patientIds: string[];
  times: { date: string; start: number; end: number };
  status: AppointmentStatus;
  booked: AppointmentDetails[];
}

// A patient with no time-holding booking that overlaps `times`; undefined
// when the tries find none. A booking that holds no time needs no free patient.
function pickFreePatient({
  tools,
  patientIds,
  times,
  status,
  booked,
}: PickFreePatientInput): string | undefined {
  const isBlocking = checkIsBlockingTime(status);
  const clashes = booked.filter((other) =>
    checkIsHoldingTimeAt({ other, times }),
  );
  const busyPatientIds = new Set(clashes.map((other) => other.patientId));

  for (let attempt = 0; attempt < PATIENT_PICK_TRIES; attempt++) {
    const patientId = tools.pick(patientIds);
    if (!isBlocking) return patientId;

    const isBusy = busyPatientIds.has(patientId);
    if (!isBusy) return patientId;
  }

  return undefined;
}

interface CheckIsHoldingTimeAtInput {
  other: AppointmentDetails;
  times: { date: string; start: number; end: number };
}

/** True when `other` holds its time and overlaps `times`. */
function checkIsHoldingTimeAt({
  other,
  times,
}: CheckIsHoldingTimeAtInput): boolean {
  const isHoldingTime = checkIsBlockingTime(other.status);
  if (!isHoldingTime) return false;

  return checkIsAppointmentOverlapping(other, times);
}

interface PickTextsInput {
  tools: RandomTools;
  role: Role;
  status: AppointmentStatus;
}

type AppointmentTexts = Pick<
  AppointmentDetails,
  'reason' | 'notes' | 'cancellationReason'
>;

function pickTexts({ tools, role, status }: PickTextsInput): AppointmentTexts {
  const isNurse = role === Role.Nurse;
  const reasons = isNurse ? NURSE_REASONS : DOCTOR_REASONS;
  const isCancelled = status === AppointmentStatus.Cancelled;
  const isWithNotes = tools.checkIsChosen(NOTES_SHARE);

  const reason = tools.pick(reasons);
  const notes = isWithNotes ? tools.pick(NOTES) : null;
  const cancellationReason = isCancelled
    ? tools.pick(CANCELLATION_REASONS)
    : null;

  return { reason, notes, cancellationReason };
}
