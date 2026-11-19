import { hash } from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { withTestDatabase } from './database.js';

// Same cost as BcryptPasswordHasher. Login compares this hash with the password.
const BCRYPT_COST = 10;

export interface SeededUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  // A Role value from @practio/permissions.
  role: string;
  password: string;
}

export interface SeededResetToken {
  rawToken: string;
}

// There is no signup route, so a test inserts the account the API will look up.
export interface SeedUserOptions {
  password?: string;
  // A Role value from @practio/permissions.
  role?: string;
  // Defaults give a unique email and the name Ada Lovelace.
  email?: string;
  firstName?: string;
  lastName?: string;
}

export async function seedUser(
  databaseName: string,
  {
    password = 'secret',
    role = 'receptionist',
    email = `auth-${randomUUID()}@example.com`,
    firstName = 'Ada',
    lastName = 'Lovelace',
  }: SeedUserOptions = {},
): Promise<SeededUser> {
  const passwordHash = await hash(password, BCRYPT_COST);

  return withTestDatabase(databaseName, async (client) => {
    const inserted = await client.query<{
      id: string;
      email: string;
      first_name: string;
      last_name: string;
      role: string;
    }>(
      `insert into users (email, password_hash, first_name, last_name, role)
       values ($1, $2, $3, $4, $5)
       returning id, email, first_name, last_name, role`,
      [email, passwordHash, firstName, lastName, role],
    );
    const row = inserted.rows[0];
    if (!row) throw new Error('Inserting a test user returned no row');

    return {
      id: row.id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      role: row.role,
      password,
    };
  });
}

// The API stores sha256(rawToken), the same digest Sha256TokenDigest writes.
export async function seedPasswordResetToken(
  databaseName: string,
  userId: string,
  options: { expiresAt?: Date } = {},
): Promise<SeededResetToken> {
  const rawToken = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = options.expiresAt ?? new Date(Date.now() + 30 * 60 * 1000);

  await withTestDatabase(databaseName, async (client) => {
    await client.query(
      `insert into password_reset_tokens (user_id, token_hash, expires_at)
       values ($1, $2, $3)`,
      [userId, tokenHash, expiresAt],
    );
  });

  return { rawToken };
}

// Login creates refresh sessions, and a reset request creates a token row.
// Remove both before the account.
export async function deleteSeededUser(
  databaseName: string,
  userId: string,
): Promise<void> {
  if (!userId) return;

  await withTestDatabase(databaseName, async (client) => {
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
  });
}

export async function countPasswordResetTokens(
  databaseName: string,
  userId: string,
): Promise<number> {
  return countRows(
    databaseName,
    'select count(*)::int as count from password_reset_tokens where user_id = $1',
    userId,
  );
}

export async function countPasswordResetTokensForEmail(
  databaseName: string,
  email: string,
): Promise<number> {
  return countRows(
    databaseName,
    `select count(*)::int as count
     from password_reset_tokens
     where user_id in (select id from users where email = $1)`,
    email,
  );
}

async function countRows(
  databaseName: string,
  sql: string,
  value: string,
): Promise<number> {
  return withTestDatabase(databaseName, async (client) => {
    const result = await client.query<{ count: number }>(sql, [value]);

    return Number(result.rows[0]?.count ?? 0);
  });
}
