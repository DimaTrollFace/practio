import { hash } from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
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

export interface SeededResetToken {
  rawToken: string;
}

// The API stores sha256(rawToken), the same digest Sha256TokenDigest writes.
export async function seedPasswordResetToken(
  userId: string,
): Promise<SeededResetToken> {
  const rawToken = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const client = await connect();

  try {
    await client.query(
      `insert into password_reset_tokens (user_id, token_hash, expires_at)
       values ($1, $2, $3)`,
      [userId, tokenHash, expiresAt],
    );

    return { rawToken };
  } finally {
    await client.end();
  }
}

// Login creates refresh sessions, and a reset request creates a token row.
// Remove both before the account.
export async function deleteSeededUser(userId: string): Promise<void> {
  if (!userId) return;

  const client = await connect();

  try {
    await client.query('begin');
    try {
      await client.query('delete from refresh_sessions where user_id = $1', [userId]);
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

export async function countPasswordResetTokens(userId: string): Promise<number> {
  return countTokens(
    'select count(*)::int as count from password_reset_tokens where user_id = $1',
    userId,
  );
}

export async function countPasswordResetTokensForEmail(
  email: string,
): Promise<number> {
  return countTokens(
    `select count(*)::int as count
     from password_reset_tokens
     where user_id in (select id from users where email = $1)`,
    email,
  );
}

async function countTokens(sql: string, value: string): Promise<number> {
  const client = await connect();

  try {
    const result = await client.query<{ count: number }>(sql, [value]);

    return Number(result.rows[0]?.count ?? 0);
  } finally {
    await client.end();
  }
}
