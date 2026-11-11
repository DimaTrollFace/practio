import { hash } from 'bcrypt';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { Client } from 'pg';

// Playwright loads this file as CommonJS, so keep the path lookup off import.meta.
function workspaceRoot(): string {
  let current = process.cwd();

  while (!existsSync(resolve(current, 'nx.json'))) {
    const parent = resolve(current, '..');
    if (parent === current) {
      throw new Error('Could not find the workspace root');
    }
    current = parent;
  }

  return current;
}

const root = workspaceRoot();

// Same files and precedence as the API: the first file wins.
config({ path: resolve(root, 'apps/api/.env') });
config({ path: resolve(root, '.env') });

// Same cost as BcryptPasswordHasher. Login compares this hash with the password.
const BCRYPT_COST = 10;

export interface SeededUser {
  id: string;
  email: string;
  password: string;
}

// There is no signup route, so a test inserts the account the API will look up.
export async function seedUser(password = 'secret'): Promise<SeededUser> {
  const email = `auth-${randomUUID()}@example.com`;
  const passwordHash = await hash(password, BCRYPT_COST);
  const client = await connect();

  try {
    const inserted = await client.query<{ id: string; email: string }>(
      `insert into users (email, password_hash)
       values ($1, $2)
       returning id, email`,
      [email, passwordHash],
    );
    const row = inserted.rows[0];
    if (!row) throw new Error('Inserting a test user returned no row');

    return { id: row.id, email: row.email, password };
  } finally {
    await client.end();
  }
}

// Login creates a refresh session. Remove it before the account.
export async function deleteSeededUser(userId: string): Promise<void> {
  if (!userId) return;

  const client = await connect();

  try {
    await client.query('begin');
    try {
      await client.query('delete from refresh_sessions where user_id = $1', [
        userId,
      ]);
      await client.query(
        'delete from password_reset_tokens where user_id = $1',
        [userId],
      );
      await client.query('delete from users where id = $1', [userId]);
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  } finally {
    await client.end();
  }
}

async function connect(): Promise<Client> {
  const client = new Client({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'practio',
    password: process.env.DB_PASSWORD ?? 'practio',
    database: process.env.DB_NAME ?? 'practio',
  });
  await client.connect();
  return client;
}
