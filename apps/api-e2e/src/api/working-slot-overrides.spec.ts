import { randomUUID } from 'node:crypto';
import {
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import { login, usersRequest } from '../support/auth-http';
import {
  BURSTS,
  overlappingStartTimes,
  PARALLEL_REQUESTS,
} from '../support/concurrency';

const database = databaseNames.e2e;
const DATE = '2026-11-21';
// Covers every date these tests use.
const PERIOD = '?from=2026-11-01&to=2026-11-30';

interface OverrideBody {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
}

// Only admin holds EmployeesWrite; every role holds EmployeesRead.
const actors = {} as Record<'admin' | 'receptionist', SeededUser>;
const tokens = {} as Record<keyof typeof actors, string>;
let employee: SeededUser;

function overridesRequest(input: {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path?: string;
  body?: unknown;
  accessToken?: string;
  employeeId?: string;
}) {
  const {
    method,
    path = '',
    body,
    accessToken = tokens.admin,
    employeeId = employee.id,
  } = input;

  return usersRequest({
    method,
    path: `/${employeeId}/working-slot-overrides${path}`,
    body,
    accessToken,
  });
}

async function createOverride(body: unknown): Promise<OverrideBody> {
  const response = await overridesRequest({ method: 'POST', body });
  expect(response.status).toBe(201);
  return response.body as OverrideBody;
}

async function clearOverrides() {
  const listed = await overridesRequest({ method: 'GET', path: PERIOD });
  for (const override of listed.body as OverrideBody[]) {
    await overridesRequest({ method: 'DELETE', path: `/${override.id}` });
  }
}

beforeAll(async () => {
  for (const role of ['admin', 'receptionist'] as const) {
    actors[role] = await seedUser(database, { role });
    const loggedIn = await login({
      email: actors[role].email,
      password: actors[role].password,
    });
    expect(loggedIn.status).toBe(200);
    tokens[role] = (loggedIn.body as { accessToken: string }).accessToken;
  }
  employee = await seedUser(database, { role: 'doctor' });
});

afterEach(clearOverrides);

afterAll(async () => {
  for (const user of [...Object.values(actors), employee]) {
    await deleteSeededUser(database, user.id);
  }
});

describe('working slot overrides', () => {
  it('creates, lists, updates and deletes overrides', async () => {
    const afternoon = await createOverride({
      date: DATE,
      startTime: '14:00',
      endTime: '18:00',
    });
    const morning = await createOverride({
      date: DATE,
      startTime: '09:00',
      endTime: '13:00',
    });
    expect(morning).toEqual({
      id: expect.any(String),
      date: DATE,
      startTime: '09:00',
      endTime: '13:00',
    });

    const listed = await overridesRequest({
      method: 'GET',
      path: PERIOD,
      accessToken: tokens.receptionist,
    });
    expect(listed.status).toBe(200);
    expect(listed.body).toEqual([morning, afternoon]);

    const updated = await overridesRequest({
      method: 'PATCH',
      path: `/${morning.id}`,
      body: { date: '2026-11-22', endTime: '14:00' },
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toEqual({
      ...morning,
      date: '2026-11-22',
      endTime: '14:00',
    });

    const deleted = await overridesRequest({
      method: 'DELETE',
      path: `/${afternoon.id}`,
    });
    expect(deleted.status).toBe(204);
    const after = await overridesRequest({ method: 'GET', path: PERIOD });
    expect((after.body as OverrideBody[]).map((item) => item.id)).toEqual([
      morning.id,
    ]);
  });

  it('lists only the dates in the period, both ends included', async () => {
    const first = await createOverride({
      date: '2026-11-01',
      startTime: '09:00',
      endTime: '13:00',
    });
    await createOverride({
      date: '2026-11-02',
      startTime: '09:00',
      endTime: '13:00',
    });

    const listed = await overridesRequest({
      method: 'GET',
      path: '?from=2026-10-01&to=2026-11-01',
    });

    expect(listed.status).toBe(200);
    expect(listed.body).toEqual([first]);
  });

  it('answers 409 for an overlapping override', async () => {
    await createOverride({ date: DATE, startTime: '09:00', endTime: '13:00' });

    const response = await overridesRequest({
      method: 'POST',
      body: { date: DATE, startTime: '12:00', endTime: '15:00' },
    });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'OVERLAPPING_WORKING_SLOT' });
  });

  // Many requests in several bursts, so that without the lock at least two
  // of them almost surely interleave between the overlap check and the write.
  it('keeps one of several overlapping overrides sent at the same time', async () => {
    for (let burst = 0; burst < BURSTS; burst += 1) {
      const responses = await Promise.all(
        overlappingStartTimes().map((startTime) =>
          overridesRequest({
            method: 'POST',
            body: { date: DATE, startTime, endTime: '15:00' },
          }),
        ),
      );

      const created = responses.filter((response) => response.status === 201);
      const rejected = responses.filter((response) => response.status === 409);
      expect(created).toHaveLength(1);
      expect(rejected).toHaveLength(PARALLEL_REQUESTS - 1);
      const listed = await overridesRequest({ method: 'GET', path: PERIOD });
      expect(listed.body).toHaveLength(1);

      await clearOverrides();
    }
  });

  it('answers 400 for an end before the start or a malformed date', async () => {
    const reversed = await overridesRequest({
      method: 'POST',
      body: { date: DATE, startTime: '18:00', endTime: '09:00' },
    });
    expect(reversed.status).toBe(400);
    expect(reversed.body).toMatchObject({ code: 'INVALID_TIME_RANGE' });

    const malformed = await overridesRequest({
      method: 'POST',
      body: { date: '2026-02-30', startTime: '09:00', endTime: '18:00' },
    });
    expect(malformed.status).toBe(400);
  });

  it('answers 400 for a missing or reversed period', async () => {
    const missing = await overridesRequest({ method: 'GET' });
    expect(missing.status).toBe(400);

    const reversed = await overridesRequest({
      method: 'GET',
      path: '?from=2026-11-30&to=2026-11-01',
    });
    expect(reversed.status).toBe(400);
    expect(reversed.body).toMatchObject({ code: 'INVALID_TIME_RANGE' });
  });

  it('answers 404 for an unknown employee or override', async () => {
    const unknownEmployee = await overridesRequest({
      method: 'GET',
      path: PERIOD,
      employeeId: randomUUID(),
    });
    expect(unknownEmployee.status).toBe(404);
    expect(unknownEmployee.body).toMatchObject({ code: 'EMPLOYEE_NOT_FOUND' });

    const unknownOverride = await overridesRequest({
      method: 'DELETE',
      path: `/${randomUUID()}`,
    });
    expect(unknownOverride.status).toBe(404);
    expect(unknownOverride.body).toMatchObject({
      code: 'WORKING_SLOT_OVERRIDE_NOT_FOUND',
    });
  });

  it('answers 403 when the role lacks employees:write', async () => {
    const response = await overridesRequest({
      method: 'POST',
      accessToken: tokens.receptionist,
      body: { date: DATE, startTime: '09:00', endTime: '18:00' },
    });

    expect(response.status).toBe(403);
  });
});
