import 'reflect-metadata';
import { ConflictException } from '@nestjs/common';
import { Role } from '@practio/permissions';
import { ensureDatabase } from '@practio/testing-db';
import { compare, getRounds } from 'bcrypt';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { UserOrmEntity } from './user.orm-entity';
import { UsersService } from './users.service';

// A database of its own, so other suites' truncates don't race this one.
const DATABASE = 'practio_test_users_service';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

const input = {
  email: 'Ada.Lovelace@Example.com ',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: Role.Doctor,
};

describe('UsersService', () => {
  let dataSource: DataSource;
  let repository: Repository<UserOrmEntity>;
  let service: UsersService;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [UserOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    repository = dataSource.getRepository(UserOrmEntity);
    service = new UsersService(repository);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE users CASCADE');
  });

  describe('create', () => {
    it('stores the user under the normalized email and returns its summary', async () => {
      const created = await service.create(input);

      expect(created).toEqual({
        id: expect.any(String),
        email: 'ada.lovelace@example.com',
        firstName: 'Ada',
        lastName: 'Lovelace',
        role: Role.Doctor,
        createdAt: expect.any(Date),
      });
      expect(created).not.toHaveProperty('passwordHash');

      const row = await repository.findOneByOrFail({ id: created.id });
      expect(row).toMatchObject({
        email: 'ada.lovelace@example.com',
        role: Role.Doctor,
      });
    });

    it('stores a bcrypt hash that no obvious password matches', async () => {
      const { id } = await service.create(input);
      const { passwordHash } = await repository.findOneByOrFail({ id });

      expect(getRounds(passwordHash)).toBe(10);
      for (const guess of ['', 'password', input.email, input.firstName]) {
        await expect(compare(guess, passwordHash)).resolves.toBe(false);
      }
    });

    it('generates a different password for every user', async () => {
      const first = await service.create(input);
      const second = await service.create({
        ...input,
        email: 'grace@example.com',
      });

      const [a, b] = await Promise.all([
        repository.findOneByOrFail({ id: first.id }),
        repository.findOneByOrFail({ id: second.id }),
      ]);
      expect(a.passwordHash).not.toBe(b.passwordHash);
    });

    it('rejects an email that is taken, whatever its case', async () => {
      await service.create(input);

      await expect(
        service.create({ ...input, email: 'ADA.LOVELACE@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(repository.count()).resolves.toBe(1);
    });
  });
});
