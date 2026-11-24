import 'reflect-metadata';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Role } from '@practio/permissions';
import { ensureDatabase } from '@practio/testing-db';
import { compare, getRounds } from 'bcrypt';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../shared/database/testing/create-transaction-host';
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

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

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
    service = new UsersService(await createTransactionHost(dataSource));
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

  describe('listAll', () => {
    it('returns every user by last name, first name, then id, without hashes', async () => {
      const save = (id: string, firstName: string, lastName: string) =>
        repository.save({
          id,
          email: `${id}@example.com`,
          firstName,
          lastName,
          role: Role.Doctor,
          passwordHash: 'hash',
        });
      await save('44444444-4444-4444-8444-444444444444', 'Ann', 'Lee');
      await save('33333333-3333-4333-8333-333333333333', 'Ann', 'Lee');
      await save('22222222-2222-4222-8222-222222222222', 'Bob', 'Adams');
      await save('11111111-1111-4111-8111-111111111111', 'Zoe', 'Lee');

      const users = await service.listAll();

      expect(users.map(({ id }) => id)).toEqual([
        '22222222-2222-4222-8222-222222222222',
        '33333333-3333-4333-8333-333333333333',
        '44444444-4444-4444-8444-444444444444',
        '11111111-1111-4111-8111-111111111111',
      ]);
      expect(users[0]).not.toHaveProperty('passwordHash');
    });
  });

  describe('getSummary', () => {
    it('returns the user without its password hash', async () => {
      const created = await service.create(input);

      const found = await service.getSummary(created.id);

      expect(found).toEqual(created);
      expect(found).not.toHaveProperty('passwordHash');
    });

    it('throws not found for an unknown id', async () => {
      await expect(service.getSummary(MISSING_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('changes only the fields it is given', async () => {
      const created = await service.create(input);

      const updated = await service.update(created.id, {
        lastName: 'King',
        role: Role.Nurse,
      });

      expect(updated).toEqual({
        ...created,
        lastName: 'King',
        role: Role.Nurse,
      });
      await expect(
        repository.findOneByOrFail({ id: created.id }),
      ).resolves.toMatchObject({ firstName: 'Ada', lastName: 'King' });
    });

    it('stores a new email in its normalized form', async () => {
      const created = await service.create(input);

      const updated = await service.update(created.id, {
        email: ' Ada.King@Example.com',
      });

      expect(updated.email).toBe('ada.king@example.com');
    });

    it('keeps the password hash', async () => {
      const { id } = await service.create(input);
      const before = await repository.findOneByOrFail({ id });

      await service.update(id, { firstName: 'Augusta' });

      const after = await repository.findOneByOrFail({ id });
      expect(after.passwordHash).toBe(before.passwordHash);
    });

    it('accepts its own email back', async () => {
      const created = await service.create(input);

      await expect(
        service.update(created.id, { email: created.email }),
      ).resolves.toEqual(created);
    });

    it("rejects another user's email", async () => {
      await service.create(input);
      const grace = await service.create({
        ...input,
        email: 'grace@example.com',
      });

      await expect(
        service.update(grace.id, { email: 'ADA.LOVELACE@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(
        repository.findOneByOrFail({ id: grace.id }),
      ).resolves.toMatchObject({ email: 'grace@example.com' });
    });

    it('throws not found for an unknown id', async () => {
      await expect(
        service.update(MISSING_ID, { firstName: 'Nobody' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes the user', async () => {
      const created = await service.create(input);

      await service.remove({ id: created.id, actorId: MISSING_ID });

      await expect(repository.findOneBy({ id: created.id })).resolves.toBe(
        null,
      );
    });

    it('throws not found for an unknown id', async () => {
      const actor = await service.create(input);

      await expect(
        service.remove({ id: MISSING_ID, actorId: actor.id }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('refuses to delete the caller and keeps the row', async () => {
      const created = await service.create(input);

      await expect(
        service.remove({ id: created.id, actorId: created.id }),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(
        repository.findOneBy({ id: created.id }),
      ).resolves.not.toBeNull();
    });
  });
});
