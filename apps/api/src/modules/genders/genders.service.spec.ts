import 'reflect-metadata';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../shared/database/testing/create-transaction-host';
import { PatientOrmEntity } from '../patients/patient.orm-entity';
import { GenderOrmEntity } from './gender.orm-entity';
import { GendersService } from './genders.service';

// A database of its own, so other suites' truncates don't race this one.
const DATABASE = 'practio_test_genders_service';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

describe('GendersService', () => {
  let dataSource: DataSource;
  let repository: Repository<GenderOrmEntity>;
  let service: GendersService;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [GenderOrmEntity, PatientOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    repository = dataSource.getRepository(GenderOrmEntity);
    service = new GendersService(await createTransactionHost(dataSource));
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE patients, genders CASCADE');
  });

  describe('create', () => {
    it('stores the gender and returns it', async () => {
      const created = await service.create({ name: 'Female' });

      expect(created).toEqual({ id: expect.any(String), name: 'Female' });
      await expect(
        repository.findOneByOrFail({ id: created.id }),
      ).resolves.toMatchObject({ name: 'Female' });
    });

    it('rejects a name that is taken', async () => {
      await service.create({ name: 'Female' });

      await expect(service.create({ name: 'Female' })).rejects.toBeInstanceOf(
        ConflictException,
      );
      await expect(repository.count()).resolves.toBe(1);
    });
  });

  describe('list', () => {
    it('returns every gender sorted by name', async () => {
      for (const name of ['Other', 'Female', 'Male']) {
        await service.create({ name });
      }

      const names = (await service.list()).map((gender) => gender.name);

      expect(names).toEqual(['Female', 'Male', 'Other']);
    });
  });

  describe('get', () => {
    it('returns the gender', async () => {
      const created = await service.create({ name: 'Male' });

      await expect(service.get(created.id)).resolves.toEqual(created);
    });

    it('throws not found for an unknown id', async () => {
      await expect(service.get(MISSING_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('renames the gender', async () => {
      const created = await service.create({ name: 'Male' });

      await expect(
        service.update(created.id, { name: 'Man' }),
      ).resolves.toEqual({ id: created.id, name: 'Man' });
    });

    it('keeps the name when none is given', async () => {
      const created = await service.create({ name: 'Male' });

      await expect(service.update(created.id, {})).resolves.toEqual(created);
    });

    it("rejects another gender's name", async () => {
      await service.create({ name: 'Female' });
      const male = await service.create({ name: 'Male' });

      await expect(
        service.update(male.id, { name: 'Female' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('throws not found for an unknown id', async () => {
      await expect(
        service.update(MISSING_ID, { name: 'Nobody' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes the gender', async () => {
      const created = await service.create({ name: 'Other' });

      await service.remove(created.id);

      await expect(repository.findOneBy({ id: created.id })).resolves.toBe(
        null,
      );
    });

    it('throws not found for an unknown id', async () => {
      await expect(service.remove(MISSING_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('refuses to delete a gender a patient has, and keeps it', async () => {
      const created = await service.create({ name: 'Female' });
      await dataSource.getRepository(PatientOrmEntity).save({
        firstName: 'Ada',
        lastName: 'Lovelace',
        genderId: created.id,
      });

      await expect(service.remove(created.id)).rejects.toBeInstanceOf(
        ConflictException,
      );
      await expect(
        repository.findOneBy({ id: created.id }),
      ).resolves.not.toBeNull();
    });
  });
});
