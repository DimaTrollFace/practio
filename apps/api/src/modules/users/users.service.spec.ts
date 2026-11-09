import 'reflect-metadata';
import { Client } from 'pg';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { UserOrmEntity } from './user.orm-entity';
import { UsersService } from './users.service';

// Same database as the auth repository suites, and still not the app database.
const TEST_DATABASE = 'practio_test';
const EMAIL = 'person@example.com';
const ORIGINAL_HASH = 'old-hash';
const REPLACEMENT_HASH = 'new-hash';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

function quoteIdent(name: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
    throw new Error(`Refusing to create a database named ${name}`);
  }

  return `"${name}"`;
}

async function withClient(
  database: string,
  run: (client: Client) => Promise<void>,
): Promise<void> {
  const client = new Client({ ...connection, database });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}

// PrimaryGeneratedColumn('uuid') defaults to uuid_generate_v4(), same as the app
// database. A newly created database does not have that extension yet.
async function ensureTestDatabase(): Promise<void> {
  await withClient(process.env.DB_NAME ?? 'practio', async (admin) => {
    const existing = await admin.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [TEST_DATABASE],
    );
    if (existing.rowCount !== 0) return;

    await admin.query(`CREATE DATABASE ${quoteIdent(TEST_DATABASE)}`);
  });

  await withClient(TEST_DATABASE, async (test) => {
    await test.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  });
}

describe('UsersService', () => {
  let dataSource: DataSource;
  let rows: Repository<UserOrmEntity>;
  let service: UsersService;

  beforeAll(async () => {
    await ensureTestDatabase();
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: TEST_DATABASE,
      entities: [UserOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    rows = dataSource.getRepository(UserOrmEntity);
    service = new UsersService(rows);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await rows.clear();
  });

  describe('updatePasswordHash', () => {
    it('replaces the password hash and leaves the email alone', async () => {
      const user = await rows.save({
        email: EMAIL,
        passwordHash: ORIGINAL_HASH,
      });

      await service.updatePasswordHash(user.id, REPLACEMENT_HASH);

      const stored = await rows.findOneBy({ id: user.id });
      expect(stored?.passwordHash).toBe(REPLACEMENT_HASH);
      expect(stored?.email).toBe(EMAIL);
    });
  });
});
