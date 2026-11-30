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
  usersRequest,
} from '../support/auth-http';

const database = databaseNames.e2e;
const DAY_MS = 24 * 60 * 60 * 1000;

// A Monday 15 to 21 days from today: every slot that week is still ahead and
// within the 12-month booking horizon, whenever the suite runs.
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

  return thisMonday + 21 * DAY_MS;
}

const SUITE_MONDAY = findSuiteMonday();

/** The ISO date `offset` days after this suite's Monday. */
function suiteDay(offset: number): string {
  const date = new Date(SUITE_MONDAY + offset * DAY_MS);

  return date.toISOString().slice(0, 10);
}

const SATURDAY_BEFORE = suiteDay(-2);
const MONDAY = suiteDay(0);
const TUESDAY = suiteDay(1);
const WEDNESDAY = suiteDay(2);
const THURSDAY = suiteDay(3);
const SUNDAY = suiteDay(6);
const NEXT_MONDAY = suiteDay(7);
// 42 days after SATURDAY_BEFORE, one more than a listed period may span.
const FORTY_TWO_DAYS_LATER = suiteDay(40);

// The list is not filtered, so this suite reads only its own employee's rows.
const WEEK = { from: MONDAY, to: SUNDAY };

interface AppointmentBody {
  id: string;
  patientId: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
  };
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  reason: string | null;
  notes: string | null;
  cancellationReason: string | null;
}

// Every role holds calendar:read and calendar:write.
let actor: SeededUser;
// Sets the employee's working hours, which needs employees:write.
let admin: SeededUser;
let token: string;
let employee: SeededUser;
let patientId: string;
const createdIds = new Set<string>();

function newAppointment(overrides: Record<string, unknown> = {}) {
  return {
    patientId,
    employeeId: employee.id,
    date: TUESDAY,
    startTime: '10:00',
    endTime: '10:30',
    ...overrides,
  };
}

async function create(body: unknown): Promise<AppointmentBody> {
  const response = await appointmentsRequest({
    method: 'POST',
    accessToken: token,
    body,
  });
  expect(response.status).toBe(201);
  const created = response.body as AppointmentBody;
  createdIds.add(created.id);
  return created;
}

async function listOwn(query: Record<string, string> = WEEK) {
  const response = await appointmentsRequest({
    method: 'GET',
    accessToken: token,
    query,
  });
  expect(response.status).toBe(200);
  return (response.body as AppointmentBody[]).filter(
    (appointment) => appointment.employeeId === employee.id,
  );
}

async function loginAs(user: SeededUser): Promise<string> {
  const loggedIn = await login({ email: user.email, password: user.password });
  expect(loggedIn.status).toBe(200);
  return (loggedIn.body as { accessToken: string }).accessToken;
}

// 08:00–20:00 every day of the week; the slots go with the employee.
async function giveWorkingHours(employeeId: string) {
  admin ??= await seedUser(database, { role: 'admin' });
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

beforeAll(async () => {
  actor = await seedUser(database, { role: 'receptionist' });
  token = await loginAs(actor);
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

async function deleteCreated() {
  for (const id of createdIds) {
    await appointmentsRequest({
      method: 'DELETE',
      path: `/${id}`,
      accessToken: token,
    });
  }
  createdIds.clear();
}

// Appointments first: they hold the patient and the employee. The API refuses
// to delete a cancelled one, so the patient goes from the database with any
// appointments left.
afterAll(async () => {
  await deleteCreated();
  await deleteSeededPatient(database, { patientId });
  await deleteSeededUser(database, employee?.id);
  await deleteSeededUser(database, actor?.id);
  await deleteSeededUser(database, admin?.id);
});

describe('appointments', () => {
  it('requires an access token', async () => {
    const response = await appointmentsRequest({ method: 'GET', query: WEEK });

    expect(response.status).toBe(401);
  });

  it('creates, reads, updates and deletes an appointment', async () => {
    const created = await create(
      newAppointment({ reason: ' Back pain ', notes: '' }),
    );
    expect(created).toEqual({
      id: expect.any(String),
      patientId,
      patient: {
        id: patientId,
        firstName: 'Ada',
        lastName: expect.stringMatching(/^E2e/),
        middleName: null,
      },
      employeeId: employee.id,
      date: TUESDAY,
      startTime: '10:00',
      endTime: '10:30',
      status: 'scheduled',
      reason: 'Back pain',
      notes: null,
      cancellationReason: null,
    });

    const read = await appointmentsRequest({
      method: 'GET',
      path: `/${created.id}`,
      accessToken: token,
    });
    expect(read.status).toBe(200);
    expect(read.body).toEqual(created);

    const updated = await appointmentsRequest({
      method: 'PATCH',
      path: `/${created.id}`,
      accessToken: token,
      body: {
        status: 'confirmed',
        reason: null,
      },
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toEqual({
      ...created,
      status: 'confirmed',
      reason: null,
    });

    // Only a booking whose visit has not begun may be deleted.

    const deleted = await appointmentsRequest({
      method: 'DELETE',
      path: `/${created.id}`,
      accessToken: token,
    });
    expect(deleted.status).toBe(204);
    createdIds.delete(created.id);

    const gone = await appointmentsRequest({
      method: 'GET',
      path: `/${created.id}`,
      accessToken: token,
    });
    expect(gone.status).toBe(404);
    expect(gone.body).toMatchObject({ code: 'APPOINTMENT_NOT_FOUND' });
  });

  // Whichever runs first, the other must fail: a deleted appointment cannot be
  // cancelled (404) and a cancelled one cannot be deleted (409). Without the
  // row lock, both read "scheduled": when the cancel commits first, the delete
  // still removes the now cancelled row and both succeed. (When the delete
  // commits first, the update finds no row and the cancel gets 404 anyway.)
  it('lets only one of a cancel and a delete sent at the same time succeed', async () => {
    for (let burst = 0; burst < 5; burst += 1) {
      const created = await create(
        newAppointment({ startTime: '12:00', endTime: '12:30' }),
      );

      const [cancel, remove] = await Promise.all([
        appointmentsRequest({
          method: 'PATCH',
          path: `/${created.id}`,
          accessToken: token,
          body: { status: 'cancelled', cancellationReason: 'Patient called' },
        }),
        appointmentsRequest({
          method: 'DELETE',
          path: `/${created.id}`,
          accessToken: token,
        }),
      ]);

      const isCancelled = cancel.status === 200;
      const isDeleted = remove.status === 204;
      expect([isCancelled, isDeleted].filter(Boolean)).toHaveLength(1);

      const read = await appointmentsRequest({
        method: 'GET',
        path: `/${created.id}`,
        accessToken: token,
      });
      if (isDeleted) {
        expect(cancel.status).toBe(404);
        expect(read.status).toBe(404);
        createdIds.delete(created.id);
        continue;
      }

      expect(remove.status).toBe(409);
      expect(read.body).toMatchObject({ status: 'cancelled' });

      // A cancelled appointment cannot be deleted; restore it first, so the
      // week stays empty for the tests that list it.
      const restored = await appointmentsRequest({
        method: 'PATCH',
        path: `/${created.id}`,
        accessToken: token,
        body: { status: 'scheduled' },
      });
      expect(restored.status).toBe(200);
      const cleaned = await appointmentsRequest({
        method: 'DELETE',
        path: `/${created.id}`,
        accessToken: token,
      });
      expect(cleaned.status).toBe(204);
      createdIds.delete(created.id);
    }
  });

  it('lists the week by date and start, both ends included', async () => {
    const sundayLate = await create(
      newAppointment({
        date: SUNDAY,
        startTime: '15:00',
        endTime: '16:00',
      }),
    );
    const monday = await create(newAppointment({ date: MONDAY }));
    const sundayEarly = await create(
      newAppointment({
        date: SUNDAY,
        startTime: '09:00',
        endTime: '09:30',
      }),
    );
    const nextMonday = await create(newAppointment({ date: NEXT_MONDAY }));

    const listed = await listOwn();

    expect(listed.map((appointment) => appointment.id)).toEqual([
      monday.id,
      sundayEarly.id,
      sundayLate.id,
    ]);
    expect(listed.map((appointment) => appointment.id)).not.toContain(
      nextMonday.id,
    );
  });

  it.each([
    ['from after to', { from: SUNDAY, to: MONDAY }],
    ['more than 42 days', { from: SATURDAY_BEFORE, to: FORTY_TWO_DAYS_LATER }],
  ])('rejects a period with %s', async (_label, query) => {
    const response = await appointmentsRequest({
      method: 'GET',
      accessToken: token,
      query,
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_DATE_RANGE' });
  });

  it.each([
    ['an unknown patient', { patientId: randomUUID() }, 'PATIENT_NOT_FOUND'],
    ['an unknown employee', { employeeId: randomUUID() }, 'EMPLOYEE_NOT_FOUND'],
    ['a start after the end', { startTime: '11:00' }, 'INVALID_TIME_RANGE'],
  ])('rejects %s with 400', async (_label, change, code) => {
    const response = await appointmentsRequest({
      method: 'POST',
      accessToken: token,
      body: newAppointment(change),
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code });
  });

  it('rejects an invalid body', async () => {
    const response = await appointmentsRequest({
      method: 'POST',
      accessToken: token,
      body: newAppointment({ status: 'lost', date: '2031-02-30' }),
    });

    expect(response.status).toBe(400);
  });

  describe('booking conflicts', () => {
    // A date no other test books.
    const date = WEDNESDAY;
    let otherEmployee: SeededUser;
    let otherPatientId: string;

    beforeAll(async () => {
      otherEmployee = await seedUser(database, { role: 'doctor' });
      await giveWorkingHours(otherEmployee.id);
      const patient = await patientsRequest({
        method: 'POST',
        accessToken: token,
        body: { firstName: 'Alan', lastName: `E2e${randomUUID().slice(0, 8)}` },
      });
      expect(patient.status).toBe(201);
      otherPatientId = (patient.body as { id: string }).id;
    });

    // Appointments first: a failed check may have booked the others.
    afterAll(async () => {
      await deleteCreated();
      await deleteSeededPatient(database, { patientId: otherPatientId });
      await deleteSeededUser(database, otherEmployee?.id);
    });

    async function post(body: unknown) {
      const response = await appointmentsRequest({
        method: 'POST',
        accessToken: token,
        body,
      });
      if (response.status === 201) {
        createdIds.add((response.body as AppointmentBody).id);
      }
      return response;
    }

    it.each([
      ['the employee', () => ({ patientId: otherPatientId }), 'EMPLOYEE_BUSY'],
      ['the patient', () => ({ employeeId: otherEmployee.id }), 'PATIENT_BUSY'],
    ])('rejects an overlap with %s with 409', async (_label, change, code) => {
      const first = await create(
        newAppointment({ date, startTime: '09:00', endTime: '10:00' }),
      );

      const response = await post(
        newAppointment({
          ...change(),
          date,
          startTime: '09:30',
          endTime: '10:30',
        }),
      );

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code });

      await appointmentsRequest({
        method: 'DELETE',
        path: `/${first.id}`,
        accessToken: token,
      });
      createdIds.delete(first.id);
    });

    it('frees the time when an appointment is cancelled', async () => {
      const first = await create(
        newAppointment({ date, startTime: '11:00', endTime: '12:00' }),
      );
      const clash = newAppointment({
        date,
        startTime: '11:00',
        endTime: '11:30',
      });
      expect((await post(clash)).status).toBe(409);

      const cancelled = await appointmentsRequest({
        method: 'PATCH',
        path: `/${first.id}`,
        accessToken: token,
        body: { status: 'cancelled', cancellationReason: 'Patient called' },
      });
      expect(cancelled.status).toBe(200);

      expect((await post(clash)).status).toBe(201);
    });

    it('accepts back-to-back appointments', async () => {
      await create(
        newAppointment({ date, startTime: '13:00', endTime: '14:00' }),
      );

      expect(
        (
          await post(
            newAppointment({ date, startTime: '14:00', endTime: '15:00' }),
          )
        ).status,
      ).toBe(201);
    });

    it('rejects a move onto another appointment with 409', async () => {
      await create(
        newAppointment({ date, startTime: '16:00', endTime: '17:00' }),
      );
      const moving = await create(
        newAppointment({ date, startTime: '17:00', endTime: '18:00' }),
      );

      const response = await appointmentsRequest({
        method: 'PATCH',
        path: `/${moving.id}`,
        accessToken: token,
        body: { startTime: '16:30' },
      });

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'EMPLOYEE_BUSY' });
    });

    it('rejects an appointment outside working hours with 409', async () => {
      const response = await post(
        newAppointment({ date, startTime: '19:30', endTime: '20:30' }),
      );

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'OUTSIDE_WORKING_HOURS' });
    });

    it('rejects an appointment in the past with 409', async () => {
      const response = await post(newAppointment({ date: '2020-01-06' }));

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'APPOINTMENT_IN_PAST' });
    });

    it('refuses to move a cancelled appointment with 409', async () => {
      // A new appointment can't start cancelled, so book it, then cancel it.
      const cancelled = await create(
        newAppointment({ date, startTime: '15:00', endTime: '15:30' }),
      );
      const cancelling = await appointmentsRequest({
        method: 'PATCH',
        path: `/${cancelled.id}`,
        accessToken: token,
        body: { status: 'cancelled', cancellationReason: 'Patient called' },
      });
      expect(cancelling.status).toBe(200);

      const response = await appointmentsRequest({
        method: 'PATCH',
        path: `/${cancelled.id}`,
        accessToken: token,
        body: { startTime: '15:30', endTime: '16:00' },
      });

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'APPOINTMENT_LOCKED' });
    });
  });

  it('refuses to delete a patient who has appointments', async () => {
    await create(newAppointment());

    const response = await patientsRequest({
      method: 'DELETE',
      path: `/${patientId}`,
      accessToken: token,
    });

    expect(response.status).toBe(409);
  });

  it('refuses to delete an employee who has appointments', async () => {
    // A day no other test books, so the slot is free.
    await create(newAppointment({ date: THURSDAY }));
    // giveWorkingHours in beforeAll seeded the admin.
    const adminToken = await loginAs(admin);

    const response = await usersRequest({
      method: 'DELETE',
      path: `/${employee.id}`,
      accessToken: adminToken,
    });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'user-has-appointments' });
  });
});
