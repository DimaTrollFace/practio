import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { Client } from 'pg';

// The database you use by hand. Tests may connect here only to create another database.
const adminDatabase = 'practio';

export const databaseNames = {
  test: 'practio_test',
  e2e: 'practio_e2e',
} as const;

const safeName = /^[a-z_][a-z0-9_]*$/;

let isEnvLoaded = false;

function workspaceRoot(): string {
  let current = dirname(fileURLToPath(import.meta.url));

  while (!existsSync(resolve(current, 'nx.json'))) {
    const parent = resolve(current, '..');
    if (parent === current) {
      throw new Error('Could not find the workspace root');
    }
    current = parent;
  }

  return current;
}

// Same files and precedence as the API. Existing process env wins.
function loadEnv(): void {
  if (isEnvLoaded) return;

  isEnvLoaded = true;
  const root = workspaceRoot();
  config({ path: resolve(root, 'apps/api/.env') });
  config({ path: resolve(root, '.env') });
}

function quoteIdent(name: string): string {
  if (!safeName.test(name)) {
    throw new Error(`Refusing to use a database named ${name}`);
  }

  return `"${name}"`;
}

function assertTestDatabase(name: string): void {
  if (!safeName.test(name)) {
    throw new Error(`Refusing to use a database named ${name}`);
  }
  if (name === adminDatabase) {
    throw new Error('Refusing to write to the working database');
  }
}

function connection(database: string) {
  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'practio',
    password: process.env.DB_PASSWORD ?? 'practio',
    database,
  };
}

async function withClient(
  database: string,
  run: (client: Client) => Promise<void>,
): Promise<void> {
  const client = new Client(connection(database));
  await client.connect();

  try {
    await run(client);
  } finally {
    await client.end();
  }
}

// Creates the database when it is missing, then enables uuid-ossp.
// The connection to `practio` only runs CREATE DATABASE.
export async function ensureDatabase(name: string): Promise<void> {
  loadEnv();
  assertTestDatabase(name);

  await withClient(adminDatabase, async (admin) => {
    const existing = await admin.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [name],
    );
    if ((existing.rowCount ?? 0) > 0) return;

    await admin.query(`CREATE DATABASE ${quoteIdent(name)}`);
  });

  await withClient(name, async (client) => {
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  });
}

// Drops the database and creates it empty, so the API's migrations build every
// table from scratch. FORCE ends connections a crashed run left open.
export async function recreateDatabase(name: string): Promise<void> {
  loadEnv();
  assertTestDatabase(name);

  await withClient(adminDatabase, async (admin) => {
    const database = quoteIdent(name);
    await admin.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${database}`);
  });
}

export async function withTestDatabase<T>(
  name: string,
  run: (client: Client) => Promise<T>,
): Promise<T> {
  loadEnv();
  assertTestDatabase(name);

  const client = new Client(connection(name));
  await client.connect();

  try {
    return await run(client);
  } finally {
    await client.end();
  }
}
