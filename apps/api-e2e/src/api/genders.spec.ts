import { randomUUID } from 'node:crypto';
import {
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import { gendersRequest, login, patientsRequest } from '../support/auth-http';

const database = databaseNames.e2e;

interface GenderBody {
  id: string;
  title: string;
}

// Only admin holds settings:manage; every role holds patients:read.
const actors = {} as Record<'admin' | 'receptionist', SeededUser>;
const tokens = {} as Record<keyof typeof actors, string>;
// Rows the API created, removed afterwards (patients first: they hold genders).
const createdGenderIds: string[] = [];
const createdPatientIds: string[] = [];

// Unique per call, so reruns and other suites never collide on the title.
function newTitle() {
  return `Gender ${randomUUID().slice(0, 8)}`;
}

async function create(body: unknown, accessToken = tokens.admin) {
  const response = await gendersRequest({ method: 'POST', accessToken, body });
  if (response.status === 201) {
    createdGenderIds.push((response.body as GenderBody).id);
  }
  return response;
}

async function createOk(title = newTitle()) {
  const response = await create({ title });
  expect(response.status).toBe(201);
  return response.body as GenderBody;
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
});

afterAll(async () => {
  for (const id of createdPatientIds) {
    await patientsRequest({
      method: 'DELETE',
      path: `/${id}`,
      accessToken: tokens.admin,
    });
  }
  for (const id of createdGenderIds) {
    await gendersRequest({
      method: 'DELETE',
      path: `/${id}`,
      accessToken: tokens.admin,
    });
  }
  for (const actor of Object.values(actors)) {
    await deleteSeededUser(database, actor.id);
  }
});

describe('GET /api/genders', () => {
  it('lists the genders for any role', async () => {
    const created = await createOk();

    const response = await gendersRequest({
      method: 'GET',
      accessToken: tokens.receptionist,
    });

    expect(response.status).toBe(200);
    expect(response.body as GenderBody[]).toContainEqual(created);
  });

  it('rejects a request without an access token', async () => {
    const response = await gendersRequest({ method: 'GET' });

    expect(response.status).toBe(401);
  });
});

describe('POST /api/genders', () => {
  it('creates the gender for an admin, trimming the title', async () => {
    const title = newTitle();

    const response = await create({ title: `  ${title} ` });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ id: expect.any(String), title });
  });

  it('forbids a receptionist', async () => {
    const response = await create({ title: newTitle() }, tokens.receptionist);

    expect(response.status).toBe(403);
  });

  it('rejects a title that is taken', async () => {
    const existing = await createOk();

    const response = await create({ title: existing.title });

    expect(response.status).toBe(409);
  });

  it.each([
    ['an empty title', { title: '  ' }],
    ['a field the API does not accept', { title: 'X', code: 'x' }],
  ])('rejects %s', async (_case, body) => {
    const response = await create(body);

    expect(response.status).toBe(400);
  });
});

describe('GET, PATCH and DELETE /api/genders/:id', () => {
  it('reads, renames and deletes a gender', async () => {
    const created = await createOk();
    const path = `/${created.id}`;

    const read = await gendersRequest({
      method: 'GET',
      path,
      accessToken: tokens.receptionist,
    });
    expect(read.status).toBe(200);
    expect(read.body).toEqual(created);

    const title = newTitle();
    const renamed = await gendersRequest({
      method: 'PATCH',
      path,
      accessToken: tokens.admin,
      body: { title },
    });
    expect(renamed.status).toBe(200);
    expect(renamed.body).toEqual({ id: created.id, title });

    const deleted = await gendersRequest({
      method: 'DELETE',
      path,
      accessToken: tokens.admin,
    });
    expect(deleted.status).toBe(204);

    const gone = await gendersRequest({
      method: 'GET',
      path,
      accessToken: tokens.admin,
    });
    expect(gone.status).toBe(404);
  });

  it.each(['PATCH', 'DELETE'] as const)(
    'forbids a receptionist to %s',
    async (method) => {
      const created = await createOk();

      const response = await gendersRequest({
        method,
        path: `/${created.id}`,
        accessToken: tokens.receptionist,
        body: method === 'PATCH' ? { title: newTitle() } : undefined,
      });

      expect(response.status).toBe(403);
    },
  );

  it('refuses to delete a gender a patient has', async () => {
    const gender = await createOk();
    const patient = await patientsRequest({
      method: 'POST',
      accessToken: tokens.admin,
      body: { firstName: 'Ada', lastName: 'Lovelace', genderId: gender.id },
    });
    expect(patient.status).toBe(201);
    createdPatientIds.push((patient.body as { id: string }).id);

    const response = await gendersRequest({
      method: 'DELETE',
      path: `/${gender.id}`,
      accessToken: tokens.admin,
    });

    expect(response.status).toBe(409);
  });

  it('answers 404 for an unknown id and 400 for a malformed one', async () => {
    const unknown = await gendersRequest({
      method: 'GET',
      path: `/${randomUUID()}`,
      accessToken: tokens.admin,
    });
    const malformed = await gendersRequest({
      method: 'GET',
      path: '/not-a-uuid',
      accessToken: tokens.admin,
    });

    expect(unknown.status).toBe(404);
    expect(malformed.status).toBe(400);
  });
});
