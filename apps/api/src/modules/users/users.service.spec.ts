import 'reflect-metadata';
import { databaseNames, ensureDatabase } from '@practio/testing-db';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { UserOrmEntity } from './user.orm-entity';
import { UsersService } from './users.service';

const EMAIL = 'person@example.com';
const ORIGINAL_HASH = 'old-hash';
const REPLACEMENT_HASH = 'new-hash';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

describe('UsersService', () => {
  let dataSource: DataSource;
  let rows: Repository<UserOrmEntity>;
  let service: UsersService;

  beforeAll(async () => {
    await ensureDatabase(databaseNames.test);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: databaseNames.test,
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
