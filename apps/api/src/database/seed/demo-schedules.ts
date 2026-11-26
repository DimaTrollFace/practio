import { DayOfWeek, isoDayOfWeek } from '@practio/dates';
import { shiftDate } from './clinic-now';
import { DEMO_EMPLOYEE_EMAILS } from './demo-users';

/** Wall-clock times, `HH:mm`. */
export interface DemoInterval {
  start: string;
  end: string;
}

export interface DemoWeeklySlot extends DemoInterval {
  dayOfWeek: DayOfWeek;
}

export interface DemoOverride extends DemoInterval {
  /** `YYYY-MM-DD` */
  date: string;
}

interface DemoWeek {
  days: DayOfWeek[];
  intervals: DemoInterval[];
}

const WEEKDAYS: DayOfWeek[] = [
  DayOfWeek.Monday,
  DayOfWeek.Tuesday,
  DayOfWeek.Wednesday,
  DayOfWeek.Thursday,
  DayOfWeek.Friday,
];

/** The same intervals on each of the days. */
function toWeeklySlots({ days, intervals }: DemoWeek): DemoWeeklySlot[] {
  return days.flatMap((dayOfWeek) =>
    intervals.map((interval) => ({ dayOfWeek, ...interval })),
  );
}

// Each demo employee's weekly hours, by email. A lunch gap splits a day into
// two slots.
export const DEMO_WEEKLY_SLOTS: Record<string, DemoWeeklySlot[]> = {
  [DEMO_EMPLOYEE_EMAILS.doctor]: toWeeklySlots({
    days: WEEKDAYS,
    intervals: [
      { start: '09:00', end: '13:00' },
      { start: '14:00', end: '18:00' },
    ],
  }),
  [DEMO_EMPLOYEE_EMAILS.secondDoctor]: [
    ...toWeeklySlots({
      days: [
        DayOfWeek.Tuesday,
        DayOfWeek.Wednesday,
        DayOfWeek.Thursday,
        DayOfWeek.Friday,
      ],
      intervals: [
        { start: '11:00', end: '15:00' },
        { start: '16:00', end: '19:00' },
      ],
    }),
    ...toWeeklySlots({
      days: [DayOfWeek.Saturday],
      intervals: [{ start: '09:00', end: '14:00' }],
    }),
  ],
  [DEMO_EMPLOYEE_EMAILS.nurse]: toWeeklySlots({
    days: WEEKDAYS,
    intervals: [{ start: '08:00', end: '16:00' }],
  }),
  [DEMO_EMPLOYEE_EMAILS.secondNurse]: [
    ...toWeeklySlots({
      days: [
        DayOfWeek.Monday,
        DayOfWeek.Tuesday,
        DayOfWeek.Wednesday,
        DayOfWeek.Thursday,
      ],
      intervals: [{ start: '10:00', end: '18:00' }],
    }),
    ...toWeeklySlots({
      days: [DayOfWeek.Friday],
      intervals: [{ start: '10:00', end: '14:00' }],
    }),
  ],
};

/**
 * Changed hours on dates near `today`, by email, so the calendar shows
 * overrides. A date with an override uses only its overrides.
 */
export function listDemoOverrides(
  today: string,
): Record<string, DemoOverride[]> {
  const nextMonday = findNextMonday(today);
  const nextWednesday = shiftDate({ date: nextMonday, days: 2 });
  const nextSaturday = shiftDate({ date: nextMonday, days: 5 });

  return {
    // A short day: the doctor leaves at noon.
    [DEMO_EMPLOYEE_EMAILS.doctor]: [
      { date: nextWednesday, start: '09:00', end: '12:00' },
    ],
    // An extra Saturday morning, normally a day off for this nurse.
    [DEMO_EMPLOYEE_EMAILS.nurse]: [
      { date: nextSaturday, start: '09:00', end: '13:00' },
    ],
  };
}

// The Monday after `today`; a week ahead when today is a Monday.
function findNextMonday(today: string): string {
  const daysUntilMonday = 8 - isoDayOfWeek(today);

  return shiftDate({ date: today, days: daysUntilMonday });
}
