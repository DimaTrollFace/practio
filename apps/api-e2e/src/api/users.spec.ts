import { randomBytes } from 'node:crypto';
import {
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import { listUsers, login } from '../support/auth-http';

const database = databaseNames.e2e;

interface UserItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  createdAt: string;
}

interface UsersPageBody {
  items: UserItem[];
  total: number;
  limit: number;
  offset: number;
}

// Other files leave users in the shared database. Every seeded last name ends
// in this tag, so a search for the tag returns only the users seeded here.
const tag = `q${randomBytes(4).toString('hex')}`;

// Seeded in this order, so createdAt ascending is grace, alan, ada, zed, edsger.
// alan and zed share a full name, which makes the id tie-breaker matter.
const seeds = {
  grace: {
    firstName: 'Grace',
    lastName: `Hopper${tag}`,
    email: `grace.${tag}@example.com`,
    role: 'doctor',
  },
  alan: {
    firstName: 'Alan',
    lastName: `Turing${tag}`,
    email: `alan.${tag}@example.com`,
    role: 'nurse',
  },
  ada: {
    firstName: 'Ada',
    lastName: `Turing${tag}`,
    email: `ada.${tag}@example.com`,
    role: 'nurse',
  },
  zed: {
    firstName: 'Alan',
    lastName: `Turing${tag}`,
    email: `zed.${tag}@example.com`,
    role: 'nurse',
  },
  // The email holds the three LIKE metacharacters right after the tag.
  edsger: {
    firstName: `Edsger${tag}`,
    lastName: `Dijkstra${tag}`,
    email: `${tag}%_\\@example.com`,
    role: 'receptionist',
  },
} as const;

type SeedName = keyof typeof seeds;

const users = {} as Record<SeedName, SeededUser>;
let accessToken = '';

async function list(
  params: Record<string, string | number | undefined>,
): Promise<UsersPageBody> {
  const response = await listUsers({ accessToken, ...params });
  expect(response.status).toBe(200);
  return response.body as UsersPageBody;
}

// Names of the seeded users in response order.
function names(body: UsersPageBody): SeedName[] {
  return body.items.map((item) => {
    const entry = Object.entries(users).find(([, user]) => user.id === item.id);
    if (!entry) throw new Error(`Unexpected user ${item.email} in the result`);
    return entry[0] as SeedName;
  });
}

// alan and zed tie on name; the API breaks the tie by id in the sort direction.
function byId(first: SeedName, second: SeedName): [SeedName, SeedName] {
  return users[first].id < users[second].id
    ? [first, second]
    : [second, first];
}

beforeAll(async () => {
  for (const [name, seed] of Object.entries(seeds)) {
    users[name as SeedName] = await seedUser(database, seed);
  }

  const loggedIn = await login({
    email: users.grace.email,
    password: users.grace.password,
  });
  expect(loggedIn.status).toBe(200);
  accessToken = (loggedIn.body as { accessToken: string }).accessToken;
});

afterAll(async () => {
  for (const user of Object.values(users)) {
    await deleteSeededUser(database, user.id);
  }
});

describe('GET /api/users search', () => {
  it.each([
    ['first name', `Edsger${tag}`, ['edsger']],
    ['last name', `Hopper${tag}`, ['grace']],
    ['email', `grace.${tag}@`, ['grace']],
    ['full name', `Grace Hopper${tag}`, ['grace']],
    ['any case', `gRACE hOPPER${tag.toUpperCase()}`, ['grace']],
  ])('matches the %s', async (_field, search, expected) => {
    expect(names(await list({ search }))).toEqual(expected);
  });

  it('treats %, _ and \\ in the search as plain characters', async () => {
    // As wildcards, each of these would match every seeded user.
    expect(names(await list({ search: `${tag}%` }))).toEqual(['edsger']);
    expect(names(await list({ search: `${tag}_` }))).toEqual([]);
    expect(names(await list({ search: `${tag}%_\\` }))).toEqual(['edsger']);
    // Unescaped, the backslash would make the next % literal and match edsger.
    expect(names(await list({ search: `${tag}\\` }))).toEqual([]);
  });

  it('ignores a search of only spaces', async () => {
    const all = await list({ limit: 1 });
    const blank = await list({ limit: 1, search: '   ' });

    expect(blank.total).toBe(all.total);
  });

  it('filters by role', async () => {
    const result = await list({ search: tag, role: 'nurse' });

    expect(new Set(names(result))).toEqual(new Set(['alan', 'ada', 'zed']));
    expect(result.total).toBe(3);
  });

  it('returns no password hash', async () => {
    const [item] = (await list({ search: `Hopper${tag}` })).items;

    expect(Object.keys(item).sort()).toEqual(
      ['createdAt', 'email', 'firstName', 'id', 'lastName', 'role'].sort(),
    );
  });
});

describe('GET /api/users order', () => {
  it('sorts by last name, then first name, ascending by default', async () => {
    expect(names(await list({ search: tag }))).toEqual([
      'edsger',
      'grace',
      'ada',
      ...byId('alan', 'zed'),
    ]);
  });

  it('sorts by name descending, ties included', async () => {
    const [first, second] = byId('alan', 'zed');

    expect(names(await list({ search: tag, order: 'desc' }))).toEqual([
      second,
      first,
      'ada',
      'grace',
      'edsger',
    ]);
  });

  it.each([
    ['email', 'asc', ['ada', 'alan', 'grace', 'zed']],
    ['email', 'desc', ['zed', 'grace', 'alan', 'ada']],
    ['createdAt', 'asc', ['grace', 'alan', 'ada', 'zed']],
    ['createdAt', 'desc', ['zed', 'ada', 'alan', 'grace']],
  ])('sorts by %s %s', async (orderBy, order, expected) => {
    // `.${tag}@` leaves out edsger, whose email has no dot before the tag.
    const result = await list({ search: `.${tag}@`, orderBy, order });

    expect(names(result)).toEqual(expected);
  });
});

describe('GET /api/users paging', () => {
  it('returns the requested window and the total of every match', async () => {
    const first = await list({ search: tag, limit: 2, offset: 0 });
    const last = await list({ search: tag, limit: 2, offset: 4 });

    expect(first).toMatchObject({ total: 5, limit: 2, offset: 0 });
    expect(first.items).toHaveLength(2);
    expect(last).toMatchObject({ total: 5, limit: 2, offset: 4 });
    expect(last.items).toHaveLength(1);
  });

  it('keeps users with equal names in one order across pages', async () => {
    const whole = names(await list({ search: tag }));

    const paged: SeedName[] = [];
    for (let offset = 0; offset < whole.length; offset += 1) {
      paged.push(...names(await list({ search: tag, limit: 1, offset })));
    }

    expect(paged).toEqual(whole);
  });
});

describe('GET /api/users rejected requests', () => {
  it('rejects a request without an access token', async () => {
    const response = await listUsers({});

    expect(response.status).toBe(401);
  });

  it.each([
    ['limit below 1', { limit: 0 }],
    ['limit above 100', { limit: 101 }],
    ['negative offset', { offset: -1 }],
    ['unknown sort field', { orderBy: 'role' }],
    ['unknown direction', { order: 'up' }],
    ['unknown role', { role: 'ghost' }],
    ['search over 100 characters', { search: 'a'.repeat(101) }],
    ['unknown parameter', { foo: 'bar' }],
  ])('rejects %s', async (_case, params) => {
    const response = await listUsers({ accessToken, ...params });

    expect(response.status).toBe(400);
  });
});
