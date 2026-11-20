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

interface SlotBody {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

// Only admin holds EmployeesWrite; every role holds EmployeesRead.
const actors = {} as Record<'admin' | 'receptionist', SeededUser>;
const tokens = {} as Record<keyof typeof actors, string>;
let employee: SeededUser;

function slotsRequest(input: {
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
    path: `/${employeeId}/working-slots${path}`,
    body,
    accessToken,
  });
}

async function createSlot(body: unknown): Promise<SlotBody> {
  const response = await slotsRequest({ method: 'POST', body });
  expect(response.status).toBe(201);
  return response.body as SlotBody;
}

async function clearSlots() {
  const listed = await slotsRequest({ method: 'GET' });
  for (const slot of listed.body as SlotBody[]) {
    await slotsRequest({ method: 'DELETE', path: `/${slot.id}` });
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

afterEach(clearSlots);

afterAll(async () => {
  for (const user of [...Object.values(actors), employee]) {
    await deleteSeededUser(database, user.id);
  }
});

describe('working slots', () => {
  it('creates, lists, updates and deletes slots', async () => {
    const afternoon = await createSlot({
      dayOfWeek: 1,
      startTime: '14:00',
      endTime: '18:00',
    });
    const morning = await createSlot({
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '13:00',
    });

    const listed = await slotsRequest({
      method: 'GET',
      accessToken: tokens.receptionist,
    });
    expect(listed.status).toBe(200);
    expect(listed.body).toEqual([morning, afternoon]);

    const updated = await slotsRequest({
      method: 'PATCH',
      path: `/${morning.id}`,
      body: { endTime: '14:00' },
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toEqual({ ...morning, endTime: '14:00' });

    const deleted = await slotsRequest({
      method: 'DELETE',
      path: `/${afternoon.id}`,
    });
    expect(deleted.status).toBe(204);
    const after = await slotsRequest({ method: 'GET' });
    expect((after.body as SlotBody[]).map((slot) => slot.id)).toEqual([
      morning.id,
    ]);
  });

  it('answers 409 for an overlapping slot', async () => {
    await createSlot({ dayOfWeek: 2, startTime: '09:00', endTime: '13:00' });

    const response = await slotsRequest({
      method: 'POST',
      body: { dayOfWeek: 2, startTime: '12:00', endTime: '15:00' },
    });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'OVERLAPPING_WORKING_SLOT' });
  });

  // Many requests in several bursts, so that without the lock at least two
  // of them almost surely interleave between the overlap check and the write.
  it('keeps one of several overlapping slots sent at the same time', async () => {
    for (let burst = 0; burst < BURSTS; burst += 1) {
      const responses = await Promise.all(
        overlappingStartTimes().map((startTime) =>
          slotsRequest({
            method: 'POST',
            body: { dayOfWeek: 3, startTime, endTime: '15:00' },
          }),
        ),
      );

      const created = responses.filter((response) => response.status === 201);
      const rejected = responses.filter((response) => response.status === 409);
      expect(created).toHaveLength(1);
      expect(rejected).toHaveLength(PARALLEL_REQUESTS - 1);
      const listed = await slotsRequest({ method: 'GET' });
      expect(listed.body).toHaveLength(1);

      await clearSlots();
    }
  });

  it('answers 400 for an end before the start or a malformed time', async () => {
    const reversed = await slotsRequest({
      method: 'POST',
      body: { dayOfWeek: 2, startTime: '18:00', endTime: '09:00' },
    });
    expect(reversed.status).toBe(400);
    expect(reversed.body).toMatchObject({ code: 'INVALID_TIME_RANGE' });

    const malformed = await slotsRequest({
      method: 'POST',
      body: { dayOfWeek: 2, startTime: '9am', endTime: '18:00' },
    });
    expect(malformed.status).toBe(400);
  });

  it('answers 404 for an unknown employee or slot', async () => {
    const unknownEmployee = await slotsRequest({
      method: 'GET',
      employeeId: randomUUID(),
    });
    expect(unknownEmployee.status).toBe(404);
    expect(unknownEmployee.body).toMatchObject({ code: 'EMPLOYEE_NOT_FOUND' });

    const unknownSlot = await slotsRequest({
      method: 'DELETE',
      path: `/${randomUUID()}`,
    });
    expect(unknownSlot.status).toBe(404);
    expect(unknownSlot.body).toMatchObject({ code: 'WORKING_SLOT_NOT_FOUND' });
  });

  it('answers 403 when the role lacks employees:write', async () => {
    const response = await slotsRequest({
      method: 'POST',
      accessToken: tokens.receptionist,
      body: { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
    });

    expect(response.status).toBe(403);
  });
});
