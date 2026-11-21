import { randomUUID } from 'node:crypto';
import {
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import { gendersRequest, login, patientsRequest } from '../support/auth-http';

const database = databaseNames.e2e;

interface PatientBody {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  dateOfBirth: string | null;
  genderId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PatientsPageBody {
  items: PatientBody[];
  total: number;
  limit: number;
  offset: number;
}

// Every role holds patients:read and patients:write.
const actors = {} as Record<'admin' | 'receptionist', SeededUser>;
const tokens = {} as Record<keyof typeof actors, string>;
// Rows the API created, removed afterwards (patients first: they hold genders).
const createdPatientIds: string[] = [];
let genderId: string;

// A last name of its own, so a search finds only this suite's patients.
const marker = `E2e${randomUUID().slice(0, 8)}`;

function newPatient(overrides: Record<string, unknown> = {}) {
  return {
    firstName: 'Ada',
    lastName: marker,
    middleName: 'Augusta',
    dateOfBirth: '1815-12-10',
    genderId,
    phone: '+44 20 7946 0000',
    email: ' Ada@Example.com ',
    address: '12 St James Square, London',
    notes: 'Prefers morning visits.',
    ...overrides,
  };
}

async function create(body: unknown, accessToken = tokens.receptionist) {
  const response = await patientsRequest({ method: 'POST', accessToken, body });
  if (response.status === 201) {
    createdPatientIds.push((response.body as PatientBody).id);
  }
  return response;
}

async function createOk(overrides: Record<string, unknown> = {}) {
  const response = await create(newPatient(overrides));
  expect(response.status).toBe(201);
  return response.body as PatientBody;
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

  const gender = await gendersRequest({
    method: 'POST',
    accessToken: tokens.admin,
    body: { title: `Gender ${marker}` },
  });
  expect(gender.status).toBe(201);
  genderId = (gender.body as { id: string }).id;
});

afterAll(async () => {
  for (const id of createdPatientIds) {
    await patientsRequest({
      method: 'DELETE',
      path: `/${id}`,
      accessToken: tokens.admin,
    });
  }
  if (genderId) {
    await gendersRequest({
      method: 'DELETE',
      path: `/${genderId}`,
      accessToken: tokens.admin,
    });
  }
  for (const actor of Object.values(actors)) {
    await deleteSeededUser(database, actor.id);
  }
});

describe('POST /api/patients', () => {
  it('creates the patient for a receptionist', async () => {
    const response = await create(newPatient());

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      firstName: 'Ada',
      lastName: marker,
      middleName: 'Augusta',
      dateOfBirth: '1815-12-10',
      genderId,
      phone: '+44 20 7946 0000',
      email: 'ada@example.com',
      address: '12 St James Square, London',
      notes: 'Prefers morning visits.',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('stores blank optional fields as null', async () => {
    const created = await createOk({
      middleName: ' ',
      dateOfBirth: null,
      genderId: null,
      phone: '',
      email: undefined,
      address: undefined,
      notes: undefined,
    });

    expect(created).toMatchObject({
      middleName: null,
      dateOfBirth: null,
      genderId: null,
      phone: null,
      email: null,
      address: null,
      notes: null,
    });
  });

  it('rejects a request without an access token', async () => {
    const response = await patientsRequest({
      method: 'POST',
      body: newPatient(),
    });

    expect(response.status).toBe(401);
  });

  it.each([
    ['an unknown gender', { genderId: randomUUID() }],
    ['a field the API does not accept', { ssn: '123' }],
    ['an empty first name', { firstName: '  ' }],
    ['an impossible date of birth', { dateOfBirth: '2001-02-29' }],
    ['a future date of birth', { dateOfBirth: '2999-01-01' }],
    ['a malformed phone', { phone: 'call me' }],
    ['a malformed email', { email: 'not-an-email' }],
  ])('rejects %s', async (_case, overrides) => {
    const response = await create(newPatient(overrides));

    expect(response.status).toBe(400);
  });
});

describe('GET /api/patients', () => {
  it('searches, filters and pages the patients', async () => {
    await createOk({ firstName: 'Grace', genderId: null });
    await createOk({ firstName: 'Ada' });

    const response = await patientsRequest({
      method: 'GET',
      accessToken: tokens.receptionist,
      query: { search: marker, genderId, orderBy: 'name', limit: 100 },
    });

    expect(response.status).toBe(200);
    const page = response.body as PatientsPageBody;
    expect(page.items.length).toBeGreaterThan(0);
    for (const patient of page.items) {
      expect(patient).toMatchObject({ lastName: marker, genderId });
    }
    expect(page).toMatchObject({ total: page.items.length, offset: 0 });
  });

  it('rejects an unknown sort field', async () => {
    const response = await patientsRequest({
      method: 'GET',
      accessToken: tokens.receptionist,
      query: { orderBy: 'email' },
    });

    expect(response.status).toBe(400);
  });

  it('rejects a request without an access token', async () => {
    const response = await patientsRequest({ method: 'GET' });

    expect(response.status).toBe(401);
  });
});

describe('GET, PATCH and DELETE /api/patients/:id', () => {
  it('reads, updates and deletes a patient', async () => {
    const created = await createOk();
    const path = `/${created.id}`;
    const accessToken = tokens.receptionist;

    const read = await patientsRequest({ method: 'GET', path, accessToken });
    expect(read.status).toBe(200);
    expect(read.body).toEqual(created);

    const updated = await patientsRequest({
      method: 'PATCH',
      path,
      accessToken,
      body: { firstName: 'Augusta', phone: null, genderId: null },
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      firstName: 'Augusta',
      lastName: marker,
      phone: null,
      genderId: null,
      email: 'ada@example.com',
    });

    const deleted = await patientsRequest({
      method: 'DELETE',
      path,
      accessToken,
    });
    expect(deleted.status).toBe(204);

    const gone = await patientsRequest({ method: 'GET', path, accessToken });
    expect(gone.status).toBe(404);
  });

  it.each([
    ['a null first name', { firstName: null }],
    ['an unknown gender', { genderId: randomUUID() }],
  ])('rejects an update with %s', async (_case, body) => {
    const created = await createOk();

    const response = await patientsRequest({
      method: 'PATCH',
      path: `/${created.id}`,
      accessToken: tokens.receptionist,
      body,
    });

    expect(response.status).toBe(400);
  });

  it('answers 404 for an unknown id and 400 for a malformed one', async () => {
    const unknown = await patientsRequest({
      method: 'DELETE',
      path: `/${randomUUID()}`,
      accessToken: tokens.receptionist,
    });
    const malformed = await patientsRequest({
      method: 'GET',
      path: '/not-a-uuid',
      accessToken: tokens.receptionist,
    });

    expect(unknown.status).toBe(404);
    expect(malformed.status).toBe(400);
  });
});
