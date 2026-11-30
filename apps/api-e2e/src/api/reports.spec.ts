import { randomUUID } from 'node:crypto';
import {
  databaseNames,
  deleteSeededPatient,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import {
  appointmentsRequest,
  login,
  patientsRequest,
  reportOverviewRequest,
  usersRequest,
} from '../support/auth-http';

const database = databaseNames.e2e;
const DAY_MS = 24 * 60 * 60 * 1000;

// A Monday ten weeks ahead: away from the week the appointments suite books,
// and within the 12-month booking horizon, whenever the suite runs.
function findSuiteMonday(): number {
  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  // getUTCDay counts from Sunday (0); this counts from Monday (0).
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  const thisMonday = todayUtc - daysSinceMonday * DAY_MS;

  return thisMonday + 70 * DAY_MS;
}

const SUITE_MONDAY = findSuiteMonday();

/** The ISO date `offset` days after this suite's Monday. */
function suiteDay(offset: number): string {
  const date = new Date(SUITE_MONDAY + offset * DAY_MS);

  return date.toISOString().slice(0, 10);
}

const MONDAY = suiteDay(0);
const TUESDAY = suiteDay(1);
const SUNDAY = suiteDay(6);
const WEEK = { from: MONDAY, to: SUNDAY };
// 08:00–20:00 on each of the 7 days.
const WEEK_WORKING_MINUTES = 7 * 12 * 60;

interface StatusCountBody {
  status: string;
  count: number;
}

interface OverviewBody {
  period: { from: string; to: string };
  previousPeriod: { from: string; to: string };
  kpis: {
    current: { appointments: number; cancellationRate: number | null };
    previous: { appointments: number };
  };
  appointmentsByDay: { date: string; counts: StatusCountBody[] }[];
  statusTotals: StatusCountBody[];
  employeeLoad: {
    employeeId: string;
    bookedMinutes: number;
    workingMinutes: number;
  }[];
  busiestTimes: { dayOfWeek: number; hour: number; count: number }[];
  newPatientsByDay: { date: string; count: number }[];
}

// Every role holds calendar:read.
let actor: SeededUser;
// Sets the employee's working hours, which needs employees:write.
let admin: SeededUser;
let token: string;
let employee: SeededUser;
let patientId: string;
const createdIds: string[] = [];

async function loginAs(user: SeededUser): Promise<string> {
  const loggedIn = await login({ email: user.email, password: user.password });
  expect(loggedIn.status).toBe(200);
  return (loggedIn.body as { accessToken: string }).accessToken;
}

// 08:00–20:00 every day of the week; the slots go with the employee.
async function giveWorkingHours(employeeId: string) {
  const adminToken = await loginAs(admin);
  for (let dayOfWeek = 1; dayOfWeek <= 7; dayOfWeek += 1) {
    const response = await usersRequest({
      method: 'POST',
      path: `/${employeeId}/working-slots`,
      accessToken: adminToken,
      body: { dayOfWeek, startTime: '08:00', endTime: '20:00' },
    });
    expect(response.status).toBe(201);
  }
}

async function book(startTime: string, endTime: string): Promise<string> {
  const response = await appointmentsRequest({
    method: 'POST',
    accessToken: token,
    body: {
      patientId,
      employeeId: employee.id,
      date: TUESDAY,
      startTime,
      endTime,
    },
  });
  expect(response.status).toBe(201);
  const { id } = response.body as { id: string };
  createdIds.push(id);
  return id;
}

async function readOverview(
  query: Record<string, string> = WEEK,
): Promise<OverviewBody> {
  const response = await reportOverviewRequest({ accessToken: token, query });
  expect(response.status).toBe(200);
  return response.body as OverviewBody;
}

function countOf(counts: StatusCountBody[], status: string): number {
  const found = counts.find((count) => count.status === status);
  return found?.count ?? 0;
}

function tuesdayCounts(overview: OverviewBody): StatusCountBody[] {
  const day = overview.appointmentsByDay.find(
    (entry) => entry.date === TUESDAY,
  );
  return day?.counts ?? [];
}

beforeAll(async () => {
  actor = await seedUser(database, { role: 'receptionist' });
  token = await loginAs(actor);
  admin = await seedUser(database, { role: 'admin' });
  employee = await seedUser(database, { role: 'doctor' });
  await giveWorkingHours(employee.id);

  const patient = await patientsRequest({
    method: 'POST',
    accessToken: token,
    body: { firstName: 'Ada', lastName: `E2e${randomUUID().slice(0, 8)}` },
  });
  expect(patient.status).toBe(201);
  patientId = (patient.body as { id: string }).id;
});

// The API refuses to delete a cancelled appointment, so the patient goes from
// the database with its appointments, before the employee they belong to.
afterAll(async () => {
  for (const id of createdIds) {
    await appointmentsRequest({
      method: 'DELETE',
      path: `/${id}`,
      accessToken: token,
    });
  }
  await deleteSeededPatient(database, { patientId });
  await deleteSeededUser(database, employee?.id);
  await deleteSeededUser(database, actor?.id);
  await deleteSeededUser(database, admin?.id);
});

describe('report overview', () => {
  it('requires an access token', async () => {
    const response = await reportOverviewRequest({ query: WEEK });

    expect(response.status).toBe(401);
  });

  it('describes the period and the one before it, day by day', async () => {
    const overview = await readOverview();

    expect(overview.period).toEqual(WEEK);
    expect(overview.previousPeriod).toEqual({
      from: suiteDay(-7),
      to: suiteDay(-1),
    });
    const days = overview.appointmentsByDay.map((day) => day.date);
    expect(days).toEqual([0, 1, 2, 3, 4, 5, 6].map(suiteDay));
    const patientDays = overview.newPatientsByDay.map((day) => day.date);
    expect(patientDays).toEqual(days);
    const statuses = overview.statusTotals.map((total) => total.status);
    expect(statuses).toEqual([
      'scheduled',
      'confirmed',
      'arrived',
      'completed',
      'cancelled',
      'no-show',
    ]);
  });

  // The report is clinic-wide, so the test compares before and after its own
  // bookings rather than expecting exact totals.
  it('counts the bookings of the period, cancelled ones apart', async () => {
    const before = await readOverview();

    await book('10:00', '10:30');
    const cancelledId = await book('11:00', '12:00');
    const cancelled = await appointmentsRequest({
      method: 'PATCH',
      path: `/${cancelledId}`,
      accessToken: token,
      body: { status: 'cancelled', cancellationReason: 'Patient called' },
    });
    expect(cancelled.status).toBe(200);

    const after = await readOverview();

    const appointmentsAdded =
      after.kpis.current.appointments - before.kpis.current.appointments;
    expect(appointmentsAdded).toBe(1);
    expect(after.kpis.previous.appointments).toBe(
      before.kpis.previous.appointments,
    );
    for (const status of ['scheduled', 'cancelled']) {
      const totalAdded =
        countOf(after.statusTotals, status) -
        countOf(before.statusTotals, status);
      expect(totalAdded).toBe(1);
      const tuesdayAdded =
        countOf(tuesdayCounts(after), status) -
        countOf(tuesdayCounts(before), status);
      expect(tuesdayAdded).toBe(1);
    }

    // Only the kept booking holds the employee's time.
    const load = after.employeeLoad.find(
      (entry) => entry.employeeId === employee.id,
    );
    expect(load).toEqual({
      employeeId: employee.id,
      firstName: expect.any(String),
      lastName: expect.any(String),
      bookedMinutes: 30,
      workingMinutes: WEEK_WORKING_MINUTES,
    });
  });

  it.each([
    ['a date that does not exist', { from: '2031-02-30', to: '2031-03-01' }],
    ['a missing end', { from: MONDAY }],
  ])('answers 400 for %s', async (_name, query) => {
    const response = await reportOverviewRequest({
      accessToken: token,
      query,
    });

    expect(response.status).toBe(400);
  });

  it.each([
    ['from after to', { from: TUESDAY, to: MONDAY }],
    ['more than 366 days', { from: '2030-01-01', to: '2031-01-02' }],
  ])('answers 400 INVALID_REPORT_PERIOD for %s', async (_name, query) => {
    const response = await reportOverviewRequest({
      accessToken: token,
      query,
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_REPORT_PERIOD' });
  });
});
