import { hash } from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';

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

// Login creates refresh_sessions for this user. Remove those before the account.
export async function deleteSeededUser(userId: string): Promise<void> {
  if (!userId) return;

  const client = await connect();

  try {
    await client.query('begin');
    try {
      await client.query('delete from refresh_sessions where user_id = $1', [userId]);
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

// Same connection settings as DatabaseModule, read after test-setup loads .env.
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
