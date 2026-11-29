import { randomUUID } from 'node:crypto';
import {
  countPasswordResetTokens,
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import {
  forgotPassword,
  login,
  refresh,
  usersRequest,
} from '../support/auth-http';

const database = databaseNames.e2e;

interface UserBody {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  createdAt: string;
}

// Only admin holds EmployeesWrite; every role holds EmployeesRead.
const actors = {} as Record<'admin' | 'doctor' | 'receptionist', SeededUser>;
const tokens = {} as Record<keyof typeof actors, string>;
// Users the API created; removed with the seeded ones.
const createdIds: string[] = [];

function newEmployee(overrides: Record<string, unknown> = {}) {
  return {
    email: `new-${randomUUID()}@example.com`,
    firstName: 'Grace',
    lastName: 'Hopper',
    role: 'doctor',
    ...overrides,
  };
}

async function create(body: unknown, accessToken = tokens.admin) {
  const response = await usersRequest({ method: 'POST', accessToken, body });
  if (response.status === 201) createdIds.push((response.body as UserBody).id);
  return response;
}

async function createOk(overrides: Record<string, unknown> = {}) {
  const response = await create(newEmployee(overrides));
  expect(response.status).toBe(201);
  return response.body as UserBody;
}

beforeAll(async () => {
  for (const role of ['admin', 'doctor', 'receptionist'] as const) {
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
  for (const id of createdIds) await deleteSeededUser(database, id);
  for (const actor of Object.values(actors)) {
    await deleteSeededUser(database, actor.id);
  }
});

describe('POST /api/users', () => {
  it('creates the employee for an admin', async () => {
    const body = newEmployee({ email: `  New-${randomUUID()}@Example.COM ` });

    const response = await create(body);

    expect(response.status).toBe(201);
    const created = response.body as UserBody;
    expect(created).toMatchObject({
      email: body.email.trim().toLowerCase(),
      firstName: 'Grace',
      lastName: 'Hopper',
      role: 'doctor',
    });
    expect(created).not.toHaveProperty('passwordHash');
  });

  it.each(['doctor', 'receptionist'] as const)('forbids a %s', async (role) => {
    const response = await create(newEmployee(), tokens[role]);

    expect(response.status).toBe(403);
  });

  it('rejects a request without an access token', async () => {
    const response = await usersRequest({
      method: 'POST',
      body: newEmployee(),
    });

    expect(response.status).toBe(401);
  });

  it('rejects an email that is taken, whatever its case', async () => {
    const existing = await createOk();

    const response = await create(
      newEmployee({ email: existing.email.toUpperCase() }),
    );

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'user-email-taken' });
  });

  it.each([
    ['a field the API does not accept', { passwordHash: 'x' }],
    ['a malformed email', { email: 'not-an-email' }],
    ['an unknown role', { role: 'ghost' }],
    ['an empty first name', { firstName: '   ' }],
  ])('rejects %s', async (_case, overrides) => {
    const response = await create(newEmployee(overrides));

    expect(response.status).toBe(400);
  });
});

describe('a created employee signing in', () => {
  // Nobody knows the generated password; the employee sets one by reset.
  it('cannot log in with a guessable password', async () => {
    const created = await createOk();

    // Each one reaches the password check, so the answer must be 401.
    for (const password of ['secret', created.email]) {
      const response = await login({ email: created.email, password });
      expect(response.status).toBe(401);
    }
  });

  it('can request a password reset', async () => {
    const created = await createOk();

    const response = await forgotPassword({ email: created.email });

    expect(response.status).toBe(202);
    // The token is written after the response, so wait for it.
    await expect
      .poll(() => countPasswordResetTokens(database, created.id))
      .toBe(1);
  });
});

describe('GET /api/users/:id', () => {
  it.each(['admin', 'doctor', 'receptionist'] as const)(
    'returns the employee to a %s',
    async (role) => {
      const created = await createOk();

      const response = await usersRequest({
        method: 'GET',
        path: `/${created.id}`,
        accessToken: tokens[role],
      });

      expect(response.status).toBe(200);
      expect(response.body).toEqual(created);
    },
  );

  it('answers not found for an unknown id', async () => {
    const response = await usersRequest({
      method: 'GET',
      path: `/${randomUUID()}`,
      accessToken: tokens.admin,
    });

    expect(response.status).toBe(404);
  });

  it('rejects an id that is not a UUID', async () => {
    const response = await usersRequest({
      method: 'GET',
      path: '/42',
      accessToken: tokens.admin,
    });

    expect(response.status).toBe(400);
  });

  it('rejects a request without an access token', async () => {
    const response = await usersRequest({
      method: 'GET',
      path: `/${actors.admin.id}`,
    });

    expect(response.status).toBe(401);
  });
});

describe('PATCH /api/users/:id', () => {
  it('changes the given fields for an admin', async () => {
    const created = await createOk();

    const response = await usersRequest({
      method: 'PATCH',
      path: `/${created.id}`,
      accessToken: tokens.admin,
      body: { lastName: 'King', role: 'nurse' },
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...created,
      lastName: 'King',
      role: 'nurse',
    });
  });

  it.each(['doctor', 'receptionist'] as const)('forbids a %s', async (role) => {
    const created = await createOk();

    const response = await usersRequest({
      method: 'PATCH',
      path: `/${created.id}`,
      accessToken: tokens[role],
      body: { lastName: 'King' },
    });

    expect(response.status).toBe(403);
  });

  // The email is fixed once the user is created.
  it('rejects an email and keeps the stored one', async () => {
    const created = await createOk();

    const response = await usersRequest({
      method: 'PATCH',
      path: `/${created.id}`,
      accessToken: tokens.admin,
      body: { email: `moved-${randomUUID()}@example.com` },
    });

    expect(response.status).toBe(400);
    const found = await usersRequest({
      method: 'GET',
      path: `/${created.id}`,
      accessToken: tokens.admin,
    });
    expect(found.body).toMatchObject({ email: created.email });
  });

  it.each([
    ['a field the API does not accept', { passwordHash: 'x' }],
    ['a malformed email', { email: 'not-an-email' }],
    ['an unknown role', { role: 'ghost' }],
    ['an empty last name', { lastName: '   ' }],
  ])('rejects %s', async (_case, body) => {
    const created = await createOk();

    const response = await usersRequest({
      method: 'PATCH',
      path: `/${created.id}`,
      accessToken: tokens.admin,
      body,
    });

    expect(response.status).toBe(400);
  });

  it('rejects an id that is not a UUID', async () => {
    const response = await usersRequest({
      method: 'PATCH',
      path: '/not-a-uuid',
      accessToken: tokens.admin,
      body: { lastName: 'King' },
    });

    expect(response.status).toBe(400);
  });

  it('rejects a request without an access token', async () => {
    const created = await createOk();

    const response = await usersRequest({
      method: 'PATCH',
      path: `/${created.id}`,
      body: { lastName: 'King' },
    });

    expect(response.status).toBe(401);
  });

  it('answers not found for an unknown id', async () => {
    const response = await usersRequest({
      method: 'PATCH',
      path: `/${randomUUID()}`,
      accessToken: tokens.admin,
      body: { lastName: 'King' },
    });

    expect(response.status).toBe(404);
  });
});

// The last-admin guard is covered by the UsersService spec: the e2e database
// holds other admins, so it cannot be reached here.
describe('PATCH /api/users/me', () => {
  function updateMe(body: unknown, accessToken?: string) {
    return usersRequest({ method: 'PATCH', path: '/me', accessToken, body });
  }

  it.each(['doctor', 'receptionist'] as const)(
    'lets a %s change their own name and send their role unchanged',
    async (role) => {
      const response = await updateMe(
        { firstName: 'Augusta', lastName: 'King', role },
        tokens[role],
      );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: actors[role].id,
        firstName: 'Augusta',
        lastName: 'King',
        role,
      });
    },
  );

  it.each(['doctor', 'receptionist'] as const)(
    'forbids a %s to change their own role',
    async (role) => {
      const response = await updateMe(
        { firstName: 'Mallory', role: 'admin' },
        tokens[role],
      );

      expect(response.status).toBe(403);
      const found = await usersRequest({
        method: 'GET',
        path: `/${actors[role].id}`,
        accessToken: tokens.admin,
      });
      expect(found.body).toMatchObject({ role });
      expect(found.body).not.toMatchObject({ firstName: 'Mallory' });
    },
  );

  // A stolen access token must not be able to redirect password resets.
  it('rejects an email and keeps the stored one', async () => {
    const response = await updateMe(
      { email: `mallory-${randomUUID()}@example.com` },
      tokens.doctor,
    );

    expect(response.status).toBe(400);
    const found = await usersRequest({
      method: 'GET',
      path: `/${actors.doctor.id}`,
      accessToken: tokens.admin,
    });
    expect(found.body).toMatchObject({ email: actors.doctor.email });
  });

  it('rejects a field the API does not accept', async () => {
    const response = await updateMe({ passwordHash: 'x' }, tokens.doctor);

    expect(response.status).toBe(400);
  });

  it('rejects a request without an access token', async () => {
    const response = await updateMe({ firstName: 'Augusta' });

    expect(response.status).toBe(401);
  });
});

describe('DELETE /api/users/:id', () => {
  function remove(id: string, accessToken = tokens.admin) {
    return usersRequest({ method: 'DELETE', path: `/${id}`, accessToken });
  }

  it('deletes the employee for an admin', async () => {
    const employee = await createOk();

    const response = await remove(employee.id);

    expect(response.status).toBe(204);
    const found = await usersRequest({
      method: 'GET',
      path: `/${employee.id}`,
      accessToken: tokens.admin,
    });
    expect(found.status).toBe(404);
  });

  it("revokes the deleted employee's refresh token", async () => {
    const employee = await seedUser(database, { role: 'doctor' });
    createdIds.push(employee.id);
    const loggedIn = await login({
      email: employee.email,
      password: employee.password,
    });
    expect(loggedIn.status).toBe(200);

    expect((await remove(employee.id)).status).toBe(204);

    const refreshed = await refresh(loggedIn.refreshToken);
    expect(refreshed.status).toBe(401);
  });

  it.each(['doctor', 'receptionist'] as const)('forbids a %s', async (role) => {
    const employee = await createOk();

    const response = await remove(employee.id, tokens[role]);

    expect(response.status).toBe(403);
  });

  it('rejects a request without an access token', async () => {
    const employee = await createOk();

    const response = await usersRequest({
      method: 'DELETE',
      path: `/${employee.id}`,
    });

    expect(response.status).toBe(401);
  });

  it('refuses to let an admin delete themselves', async () => {
    const response = await remove(actors.admin.id);

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'user-self-delete' });
  });

  it('rejects an id that is not a UUID', async () => {
    const response = await remove('not-a-uuid');

    expect(response.status).toBe(400);
  });

  it('answers not found for an unknown id', async () => {
    const response = await remove(randomUUID());

    expect(response.status).toBe(404);
  });
});
