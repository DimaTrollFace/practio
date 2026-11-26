import { AppointmentStatus } from '@practio/appointments';
import { parseTime } from '@practio/dates';
import { Role } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import type { Appointment } from '../types/appointment';
import type { EmployeeSchedule } from '../types/employee-schedule';
import {
  filterByPatient,
  filterByRoles,
  findBookingConflict,
  findDayEndIds,
  checkIsAppointmentLocked,
  checkIsPastInterval,
  toCalendarEvents,
  toCalendarGrid,
  toCalendarResources,
} from './calendar-mapping';

const anna = {
  id: 'e1',
  firstName: 'Anna',
  lastName: 'Shevchenko',
  role: Role.Doctor,
};
const boris = { id: 'e2', firstName: '', lastName: '', role: Role.Doctor };

const schedules: EmployeeSchedule[] = [
  {
    employee: anna,
    days: [
      {
        date: '2026-11-23',
        source: 'weekly',
        intervals: [{ startTime: '09:00', endTime: '13:00' }],
      },
      { date: '2026-11-24', source: 'override', intervals: [] },
    ],
  },
  {
    employee: boris,
    days: [
      { date: '2026-11-23', source: 'weekly', intervals: [] },
      {
        date: '2026-11-24',
        source: 'weekly',
        intervals: [
          { startTime: '08:00', endTime: '10:00' },
          { startTime: '14:00', endTime: '18:30' },
        ],
      },
    ],
  },
];

function appointment(overrides: Partial<Appointment>): Appointment {
  return {
    id: 'a1',
    patientId: 'p1',
    patient: {
      id: 'p1',
      firstName: 'Olena',
      lastName: 'Kovalenko',
      middleName: 'Ivanivna',
    },
    employeeId: 'e1',
    date: '2026-11-23',
    startTime: '10:00',
    endTime: '10:30',
    status: AppointmentStatus.Scheduled,
    reason: null,
    notes: null,
    cancellationReason: null,
    ...overrides,
  };
}

describe('toCalendarResources', () => {
  it('makes a column per day and employee, days first, employees in API order', () => {
    const resources = toCalendarResources(schedules);

    expect(resources.map((resource) => resource.id)).toEqual([
      '2026-11-23:e1',
      '2026-11-23:e2',
      '2026-11-24:e1',
      '2026-11-24:e2',
    ]);
  });

  it('turns the intervals into working slots on that day, in minutes', () => {
    const resources = toCalendarResources(schedules);

    expect(resources[3].workingSlots).toEqual([
      { date: '2026-11-24', start: 8 * 60, end: 10 * 60 },
      { date: '2026-11-24', start: 14 * 60, end: 18 * 60 + 30 },
    ]);
    expect(resources[2].workingSlots).toEqual([]);
  });

  it('titles a column with the employee name and keeps its day', () => {
    const [first, second] = toCalendarResources(schedules);

    expect(first.title).toBe('Anna Shevchenko');
    expect(first.data).toEqual({ date: '2026-11-23', employee: anna });
    expect(second.title).toBe('');
  });
});

describe('findDayEndIds', () => {
  it('marks the last column of each day', () => {
    const resources = toCalendarResources(schedules);

    expect([...findDayEndIds(resources)]).toEqual([
      '2026-11-23:e2',
      '2026-11-24:e2',
    ]);
  });

  it('marks a lone column of a day', () => {
    const resources = toCalendarResources(schedules.slice(0, 1));

    expect([...findDayEndIds(resources)]).toEqual([
      '2026-11-23:e1',
      '2026-11-24:e1',
    ]);
  });

  it('marks none without columns', () => {
    expect(findDayEndIds([]).size).toBe(0);
  });
});

describe('toCalendarEvents', () => {
  const resources = toCalendarResources(schedules);

  it('places an appointment in its employee column on its day', () => {
    const item = appointment({ employeeId: 'e2', date: '2026-11-24' });

    expect(toCalendarEvents({ appointments: [item], resources })).toEqual([
      {
        id: 'a1',
        resourceId: '2026-11-24:e2',
        date: '2026-11-24',
        start: 10 * 60,
        end: 10 * 60 + 30,
        isTimeFree: false,
        data: item,
      },
    ]);
  });

  it('leaves out an appointment with no column', () => {
    const appointments = [
      appointment({ employeeId: 'missing' }),
      appointment({ date: '2026-12-01' }),
    ];

    expect(toCalendarEvents({ appointments, resources })).toEqual([]);
  });

  it('marks a cancelled or missed appointment as freeing its time', () => {
    const appointments = [
      appointment({ id: 'scheduled', status: AppointmentStatus.Scheduled }),
      appointment({ id: 'completed', status: AppointmentStatus.Completed }),
      appointment({ id: 'cancelled', status: AppointmentStatus.Cancelled }),
      appointment({ id: 'no-show', status: AppointmentStatus.NoShow }),
    ];

    const events = toCalendarEvents({ appointments, resources });

    expect(events.map(({ id, isTimeFree }) => ({ id, isTimeFree }))).toEqual([
      { id: 'scheduled', isTimeFree: false },
      { id: 'completed', isTimeFree: false },
      { id: 'cancelled', isTimeFree: true },
      { id: 'no-show', isTimeFree: true },
    ]);
  });
});

describe('filterByRoles', () => {
  const doctor = { employee: anna, days: [] };
  const nurse = { employee: { ...boris, role: Role.Nurse }, days: [] };
  const admin = {
    employee: { ...boris, id: 'e3', role: Role.Admin },
    days: [],
  };
  const all = [doctor, nurse, admin];

  it('keeps every schedule when no role is picked', () => {
    expect(filterByRoles({ schedules: all, roles: [] })).toBe(all);
  });

  it('keeps only the employees with a picked role', () => {
    expect(
      filterByRoles({ schedules: all, roles: [Role.Doctor, Role.Nurse] }),
    ).toEqual([doctor, nurse]);
  });
});

describe('filterByPatient', () => {
  const olena = appointment({ id: 'a1' });
  const petro = appointment({
    id: 'a2',
    patient: {
      id: 'p2',
      firstName: 'Petro',
      lastName: 'Bondar',
      middleName: null,
    },
  });
  const appointments = [olena, petro];

  it('returns every appointment for a blank query', () => {
    expect(filterByPatient({ appointments, query: '  ' })).toBe(appointments);
  });

  it('matches any part of the name, ignoring case and outer spaces', () => {
    expect(filterByPatient({ appointments, query: ' kOVAL ' })).toEqual([
      olena,
    ]);
    expect(filterByPatient({ appointments, query: 'ivanivna' })).toEqual([
      olena,
    ]);
    expect(filterByPatient({ appointments, query: 'bondar petro' })).toEqual([
      petro,
    ]);
  });

  it('returns nothing when no name matches', () => {
    expect(filterByPatient({ appointments, query: 'xyz' })).toEqual([]);
  });
});

describe('findBookingConflict', () => {
  const appointments = [
    appointment({ id: 'a1', startTime: '10:00', endTime: '11:00' }),
    appointment({
      id: 'a2',
      startTime: '12:00',
      endTime: '12:30',
      status: AppointmentStatus.Cancelled,
    }),
    // The same patient with another employee.
    appointment({
      id: 'a3',
      employeeId: 'e2',
      startTime: '14:00',
      endTime: '15:00',
    }),
    // Another patient with another employee.
    appointment({
      id: 'a4',
      patientId: 'p2',
      employeeId: 'e2',
      startTime: '16:00',
      endTime: '17:00',
    }),
  ];
  const moved = appointment({ id: 'new' });
  const check = ({
    start,
    end,
    employeeId = 'e1',
    date = '2026-11-23',
    who = moved,
  }: {
    start: string;
    end: string;
    employeeId?: string;
    date?: string;
    who?: Appointment;
  }) =>
    findBookingConflict({
      appointments,
      moved: who,
      target: {
        date,
        employeeId,
        interval: { date, start: parseTime(start), end: parseTime(end) },
      },
    });

  it('finds the employee busy at that time', () => {
    expect(check({ start: '10:30', end: '11:30' })).toBe('employee');
  });

  it('finds the patient busy with another employee', () => {
    expect(check({ start: '14:30', end: '15:30' })).toBe('patient');
  });

  it('reports the employee first, as the API does', () => {
    expect(check({ start: '14:30', end: '15:30', employeeId: 'e2' })).toBe(
      'employee',
    );
  });

  it('allows touching times and the moved appointment itself', () => {
    expect(check({ start: '11:00', end: '11:30' })).toBeNull();
    expect(
      check({ start: '10:30', end: '11:30', who: appointments[0] }),
    ).toBeNull();
  });

  it('ignores an appointment that freed its time', () => {
    expect(check({ start: '12:00', end: '12:30' })).toBeNull();
  });

  it('ignores other employees with other patients, and other dates', () => {
    expect(check({ start: '16:00', end: '17:00' })).toBeNull();
    expect(
      check({ start: '10:00', end: '11:00', date: '2026-11-24' }),
    ).toBeNull();
  });
});

describe('checkIsAppointmentLocked', () => {
  const withStatus = (status: AppointmentStatus) => ({ status }) as Appointment;

  it('locks finished and called-off appointments', () => {
    expect(
      checkIsAppointmentLocked(withStatus(AppointmentStatus.Completed)),
    ).toBe(true);
    expect(
      checkIsAppointmentLocked(withStatus(AppointmentStatus.Cancelled)),
    ).toBe(true);
    expect(checkIsAppointmentLocked(withStatus(AppointmentStatus.NoShow))).toBe(
      true,
    );
  });

  it('leaves upcoming appointments movable', () => {
    expect(
      checkIsAppointmentLocked(withStatus(AppointmentStatus.Scheduled)),
    ).toBe(false);
    expect(
      checkIsAppointmentLocked(withStatus(AppointmentStatus.Arrived)),
    ).toBe(false);
  });
});

describe('checkIsPastInterval', () => {
  const now = { date: '2026-11-24', minutes: parseTime('10:15') };
  const at = (date: string, start: string) => ({
    date,
    start: parseTime(start),
    end: parseTime(start) + 30,
  });

  it('is past on an earlier day, whatever the time', () => {
    expect(
      checkIsPastInterval({ interval: at('2026-11-23', '20:00'), now }),
    ).toBe(true);
  });

  it('is not past on a later day, whatever the time', () => {
    expect(
      checkIsPastInterval({ interval: at('2026-11-25', '08:00'), now }),
    ).toBe(false);
  });

  it('compares the start with the time today', () => {
    expect(
      checkIsPastInterval({ interval: at('2026-11-24', '10:00'), now }),
    ).toBe(true);
    expect(
      checkIsPastInterval({ interval: at('2026-11-24', '10:15'), now }),
    ).toBe(false);
  });
});

describe('toCalendarGrid', () => {
  const settings = {
    timeZone: 'Europe/Kyiv',
    title: 'Practio',
    description: '',
    calendarStartTime: '07:30',
    calendarEndTime: '21:00',
    calendarStepMinutes: 15,
    updatedAt: '2026-01-02T03:04:05.000Z',
  } as const;

  it('turns the clinic settings into minutes', () => {
    expect(toCalendarGrid({ settings, appointments: [] })).toEqual({
      start: 450,
      end: 1260,
      step: 15,
    });
  });

  it('keeps the settings when the appointments fit in them', () => {
    const appointments = [
      appointment({ startTime: '07:30', endTime: '08:00' }),
      appointment({ startTime: '20:00', endTime: '21:00' }),
    ];

    expect(toCalendarGrid({ settings, appointments })).toEqual({
      start: 450,
      end: 1260,
      step: 15,
    });
  });

  it('stretches by whole steps to the appointments outside the settings', () => {
    const appointments = [
      appointment({ startTime: '06:50', endTime: '07:20' }),
      appointment({ startTime: '20:40', endTime: '21:10' }),
    ];

    expect(toCalendarGrid({ settings, appointments })).toEqual({
      start: 405,
      end: 1275,
      step: 15,
    });
  });

  it('stays within the day', () => {
    const wideSettings = {
      ...settings,
      calendarStartTime: '00:10',
      calendarEndTime: '23:50',
      calendarStepMinutes: 30,
    };
    const appointments = [
      appointment({ startTime: '00:00', endTime: '00:30' }),
      appointment({ startTime: '23:30', endTime: '23:55' }),
    ];

    expect(toCalendarGrid({ settings: wideSettings, appointments })).toEqual({
      start: 0,
      end: 1440,
      step: 30,
    });
  });
});
