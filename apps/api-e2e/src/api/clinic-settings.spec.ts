import {
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import { clinicSettingsRequest, login } from '../support/auth-http';

const database = databaseNames.e2e;

interface ClinicSettingsBody {
  timeZone: string;
  title: string;
  description: string;
  updatedAt: string;
}

type Editable = Omit<ClinicSettingsBody, 'updatedAt'>;

// Only admin holds settings:manage; every signed-in role may read.
const actors = {} as Record<'admin' | 'doctor', SeededUser>;
const tokens = {} as Record<keyof typeof actors, string>;
// The settings row is shared by the whole e2e database; restored afterwards.
let original: Editable;

function read(accessToken = tokens.doctor) {
  return clinicSettingsRequest({ method: 'GET', accessToken });
}

async function readOk(): Promise<ClinicSettingsBody> {
  const response = await read();
  expect(response.status).toBe(200);
  return response.body as ClinicSettingsBody;
}

function patch(body: unknown, accessToken = tokens.admin) {
  return clinicSettingsRequest({ method: 'PATCH', accessToken, body });
}

async function patchOk(body: Partial<Editable>): Promise<ClinicSettingsBody> {
  const response = await patch(body);
  expect(response.status).toBe(200);
  return response.body as ClinicSettingsBody;
}

function editable({ timeZone, title, description }: Editable): Editable {
  return { timeZone, title, description };
}

beforeAll(async () => {
  for (const role of ['admin', 'doctor'] as const) {
    actors[role] = await seedUser(database, { role });
    const loggedIn = await login({
      email: actors[role].email,
      password: actors[role].password,
    });
    expect(loggedIn.status).toBe(200);
    tokens[role] = (loggedIn.body as { accessToken: string }).accessToken;
  }

  original = editable(await readOk());
});

afterAll(async () => {
  if (original) await patch(original);
  for (const actor of Object.values(actors)) {
    await deleteSeededUser(database, actor.id);
  }
});

describe('GET /api/clinic-settings', () => {
  it('returns the settings without an access token', async () => {
    const response = await clinicSettingsRequest({ method: 'GET' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(await readOk());
  });

  it('returns the settings to any signed-in role', async () => {
    const settings = await readOk();

    expect(settings).toEqual({
      timeZone: expect.any(String),
      title: expect.any(String),
      description: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(new Date(settings.updatedAt).toISOString()).toBe(settings.updatedAt);
  });
});

describe('PATCH /api/clinic-settings', () => {
  it('rejects a request without an access token', async () => {
    const response = await clinicSettingsRequest({
      method: 'PATCH',
      body: { title: 'Anonymous' },
    });

    expect(response.status).toBe(401);
  });

  it('forbids a role without settings:manage and changes nothing', async () => {
    const before = editable(await readOk());

    const response = await patch({ title: 'Doctor Clinic' }, tokens.doctor);

    expect(response.status).toBe(403);
    expect(editable(await readOk())).toEqual(before);
  });

  it('stores the trimmed values for an admin', async () => {
    const updated = await patchOk({
      timeZone: ' Europe/Warsaw ',
      title: ' Warsaw Clinic ',
      description: ' Family clinic in Warsaw. ',
    });

    const expected = {
      timeZone: 'Europe/Warsaw',
      title: 'Warsaw Clinic',
      description: 'Family clinic in Warsaw.',
    };
    expect(updated).toMatchObject(expected);
    expect(editable(await readOk())).toEqual(expected);
  });

  it('leaves the fields it is not given unchanged', async () => {
    await patchOk({ timeZone: 'Europe/Kyiv', title: 'Kyiv Clinic' });

    await patchOk({ description: 'Family clinic in Kyiv.' });

    expect(editable(await readOk())).toEqual({
      timeZone: 'Europe/Kyiv',
      title: 'Kyiv Clinic',
      description: 'Family clinic in Kyiv.',
    });
  });

  it('clears the description when it is sent empty', async () => {
    await patchOk({ description: 'Something to clear.' });

    await expect(patchOk({ description: '' })).resolves.toMatchObject({
      description: '',
    });
  });

  // Validation rules are tested in the DTO spec. These cases show the global
  // ValidationPipe applies them and rejects unknown fields.
  it.each([
    { timeZone: 'Mars/Olympus' },
    { title: '' },
    { title: null },
    { foo: 1 },
  ])('rejects %j and changes nothing', async (body) => {
    const before = editable(await readOk());

    const response = await patch(body);

    expect(response.status).toBe(400);
    expect(editable(await readOk())).toEqual(before);
  });
});
