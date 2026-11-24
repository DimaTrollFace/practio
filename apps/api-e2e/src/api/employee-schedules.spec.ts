import {
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import {
  employeeSchedulesRequest,
  login,
  usersRequest,
} from '../support/auth-http';

const database = databaseNames.e2e;
// 2026-11-23 is a Monday.
const WEEK = { from: '2026-11-23', to: '2026-11-29' };

interface ScheduleBody {
  employee: { id: string; firstName: string; lastName: string; role: string };
  days: {
    date: string;
    source: 'weekly' | 'override';
    intervals: { startTime: string; endTime: string }[];
  }[];
}

// Every role holds CalendarRead; a receptionist stands for all of them.
let receptionist: SeededUser;
let receptionistToken: string;
let adminToken: string;
let admin: SeededUser;
let scheduled: SeededUser;
let unscheduled: SeededUser;

async function addToSchedule(
  kind: 'working-slots' | 'working-slot-overrides',
  body: unknown,
) {
  const response = await usersRequest({
    method: 'POST',
    path: `/${scheduled.id}/${kind}`,
    body,
    accessToken: adminToken,
  });
  expect(response.status).toBe(201);
}

async function tokenOf(user: SeededUser): Promise<string> {
  const loggedIn = await login({ email: user.email, password: user.password });
  expect(loggedIn.status).toBe(200);
  return (loggedIn.body as { accessToken: string }).accessToken;
}

beforeAll(async () => {
  admin = await seedUser(database, { role: 'admin' });
  receptionist = await seedUser(database, { role: 'receptionist' });
  adminToken = await tokenOf(admin);
  receptionistToken = await tokenOf(receptionist);
  scheduled = await seedUser(database, {
    role: 'doctor',
    firstName: 'Ann',
    lastName: 'Lee',
  });
  unscheduled = await seedUser(database, { role: 'nurse' });

  await addToSchedule('working-slots', {
    dayOfWeek: 1,
    startTime: '09:00',
    endTime: '13:00',
  });
  await addToSchedule('working-slots', {
    dayOfWeek: 2,
    startTime: '09:00',
    endTime: '18:00',
  });
  await addToSchedule('working-slot-overrides', {
    date: '2026-11-24',
    startTime: '10:00',
    endTime: '14:00',
  });
});

// Deleting a user deletes their slots and overrides with them.
afterAll(async () => {
  for (const user of [admin, receptionist, scheduled, unscheduled]) {
    await deleteSeededUser(database, user.id);
  }
});

describe('employee schedules', () => {
  it("resolves each employee's days, overrides replacing weekly slots", async () => {
    const response = await employeeSchedulesRequest({
      query: WEEK,
      accessToken: receptionistToken,
    });

    expect(response.status).toBe(200);
    // Other suites seed users into the same database; look up ours.
    const schedules = response.body as ScheduleBody[];
    const ann = schedules.find(({ employee }) => employee.id === scheduled.id);
    expect(ann?.employee).toEqual({
      id: scheduled.id,
      firstName: 'Ann',
      lastName: 'Lee',
      role: 'doctor',
    });
    expect(ann?.days.slice(0, 3)).toEqual([
      {
        date: '2026-11-23',
        source: 'weekly',
        intervals: [{ startTime: '09:00', endTime: '13:00' }],
      },
      {
        date: '2026-11-24',
        source: 'override',
        intervals: [{ startTime: '10:00', endTime: '14:00' }],
      },
      { date: '2026-11-25', source: 'weekly', intervals: [] },
    ]);
    expect(ann?.days).toHaveLength(7);
  });

  it('lists an employee without a schedule with every day empty', async () => {
    const response = await employeeSchedulesRequest({
      query: WEEK,
      accessToken: receptionistToken,
    });

    const schedules = response.body as ScheduleBody[];
    const nurse = schedules.find(
      ({ employee }) => employee.id === unscheduled.id,
    );
    expect(nurse?.days).toHaveLength(7);
    expect(nurse?.days.every(({ intervals }) => intervals.length === 0)).toBe(
      true,
    );
  });

  it.each([
    ['from after to', { from: '2026-11-24', to: '2026-11-23' }],
    ['more than 42 days', { from: '2026-11-01', to: '2026-12-13' }],
  ])('rejects %s', async (_label, query) => {
    const response = await employeeSchedulesRequest({
      query,
      accessToken: receptionistToken,
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_DATE_RANGE' });
  });

  it('rejects a date that does not exist', async () => {
    const response = await employeeSchedulesRequest({
      query: { from: '2026-02-30', to: '2026-03-01' },
      accessToken: receptionistToken,
    });

    expect(response.status).toBe(400);
  });

  it('requires an access token', async () => {
    const response = await employeeSchedulesRequest({ query: WEEK });

    expect(response.status).toBe(401);
  });
});
