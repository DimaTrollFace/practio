import 'reflect-metadata';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { dayjs } from '@practio/dates';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../shared/database/testing/create-transaction-host';
import { ClinicSettingsOrmEntity } from '../clinic-settings/clinic-settings.orm-entity';
import { ClinicSettingsService } from '../clinic-settings/clinic-settings.service';
import { GenderOrmEntity } from '../genders/gender.orm-entity';
import {
  type CreatePatientInput,
  type ListPatientsQuery,
  PATIENT_ERROR_CODES,
  type PatientErrorCode,
} from './patient';
import { PatientOrmEntity } from './patient.orm-entity';
import { PatientsService } from './patients.service';

// A database of its own, so other suites' truncates don't race this one.
const DATABASE = 'practio_test_patients_service';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

// A 400 whose body names the wrong field by `code`.
async function expectBadRequest(
  work: Promise<unknown>,
  code: PatientErrorCode,
) {
  const error = await work.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(BadRequestException);
  expect((error as BadRequestException).getResponse()).toMatchObject({ code });
}

const listDefaults: ListPatientsQuery = {
  limit: 20,
  offset: 0,
  orderBy: 'name',
  order: 'asc',
};

describe('PatientsService', () => {
  let dataSource: DataSource;
  let repository: Repository<PatientOrmEntity>;
  let service: PatientsService;
  let clinicSettings: ClinicSettingsService;
  let femaleId: string;
  let maleId: string;

  function input(overrides: Partial<CreatePatientInput> = {}) {
    return {
      firstName: 'Ada',
      lastName: 'Lovelace',
      middleName: 'Augusta',
      dateOfBirth: '1815-12-10',
      genderId: femaleId,
      phone: '+44 20 7946 0000',
      email: ' Ada.Lovelace@Example.com',
      address: '12 St James Square, London',
      notes: 'Prefers morning visits.',
      ...overrides,
    };
  }

  async function names(query: Partial<ListPatientsQuery> = {}) {
    const page = await service.list({ ...listDefaults, ...query });
    return page.items.map((patient) => patient.firstName);
  }

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [PatientOrmEntity, GenderOrmEntity, ClinicSettingsOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    repository = dataSource.getRepository(PatientOrmEntity);
    const txHost = await createTransactionHost(dataSource);
    clinicSettings = new ClinicSettingsService(txHost);
    service = new PatientsService(txHost, clinicSettings);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await dataSource.query(
      'TRUNCATE TABLE patients, genders, clinic_settings CASCADE',
    );
    // Far from UTC, so "today" in the clinic and on the server can differ.
    await clinicSettings.update({ timeZone: 'Pacific/Kiritimati' });
    const genders = dataSource.getRepository(GenderOrmEntity);
    femaleId = (await genders.save({ title: 'Female' })).id;
    maleId = (await genders.save({ title: 'Male' })).id;
  });

  // The clinic's calendar day, in its time zone.
  function clinicDay(offsetDays: number): string {
    return dayjs()
      .tz('Pacific/Kiritimati')
      .add(offsetDays, 'day')
      .format('YYYY-MM-DD');
  }

  describe('create', () => {
    it('stores every field, with the email normalized', async () => {
      const created = await service.create(input());

      expect(created).toEqual({
        id: expect.any(String),
        firstName: 'Ada',
        lastName: 'Lovelace',
        middleName: 'Augusta',
        dateOfBirth: '1815-12-10',
        genderId: femaleId,
        phone: '+44 20 7946 0000',
        email: 'ada.lovelace@example.com',
        address: '12 St James Square, London',
        notes: 'Prefers morning visits.',
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
      await expect(
        repository.findOneByOrFail({ id: created.id }),
      ).resolves.toMatchObject({ email: 'ada.lovelace@example.com' });
    });

    it('stores missing details as null', async () => {
      const created = await service.create({
        firstName: 'Grace',
        lastName: 'Hopper',
      });

      expect(created).toMatchObject({
        middleName: null,
        dateOfBirth: null,
        genderId: null,
        phone: null,
        email: null,
        address: null,
        notes: null,
      });
    });

    it('lets two patients share an email', async () => {
      await service.create(input());

      await expect(
        service.create(input({ firstName: 'Byron' })),
      ).resolves.toMatchObject({ email: 'ada.lovelace@example.com' });
    });

    it("accepts a date of birth of today in the clinic's time zone", async () => {
      await expect(
        service.create(input({ dateOfBirth: clinicDay(0) })),
      ).resolves.toMatchObject({ dateOfBirth: clinicDay(0) });
    });

    it('rejects a future date of birth and stores nothing', async () => {
      await expectBadRequest(
        service.create(input({ dateOfBirth: clinicDay(1) })),
        PATIENT_ERROR_CODES.dateOfBirthFuture,
      );
      await expect(repository.count()).resolves.toBe(0);
    });

    it('rejects an unknown gender and stores nothing', async () => {
      await expectBadRequest(
        service.create(input({ genderId: MISSING_ID })),
        PATIENT_ERROR_CODES.genderNotFound,
      );
      await expect(repository.count()).resolves.toBe(0);
    });
  });

  describe('get', () => {
    it('returns the patient', async () => {
      const created = await service.create(input());

      await expect(service.get(created.id)).resolves.toEqual(created);
    });

    it('throws not found for an unknown id', async () => {
      await expect(service.get(MISSING_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('changes only the fields it is given', async () => {
      const created = await service.create(input());

      const updated = await service.update(created.id, {
        lastName: 'King',
        genderId: maleId,
      });

      expect(updated).toEqual({
        ...created,
        lastName: 'King',
        genderId: maleId,
        updatedAt: expect.any(Date),
      });
    });

    it('clears the optional fields set to null', async () => {
      const created = await service.create(input());

      const updated = await service.update(created.id, {
        middleName: null,
        dateOfBirth: null,
        genderId: null,
        phone: null,
        email: null,
        address: null,
        notes: null,
      });

      expect(updated).toMatchObject({
        firstName: 'Ada',
        middleName: null,
        dateOfBirth: null,
        genderId: null,
        phone: null,
        email: null,
        address: null,
        notes: null,
      });
    });

    it('stores a new email in its normalized form', async () => {
      const created = await service.create(input());

      const updated = await service.update(created.id, {
        email: ' Ada.King@Example.com ',
      });

      expect(updated.email).toBe('ada.king@example.com');
    });

    it('rejects a future date of birth and keeps the old one', async () => {
      const created = await service.create(input());

      await expectBadRequest(
        service.update(created.id, { dateOfBirth: clinicDay(1) }),
        PATIENT_ERROR_CODES.dateOfBirthFuture,
      );
      await expect(
        repository.findOneByOrFail({ id: created.id }),
      ).resolves.toMatchObject({ dateOfBirth: '1815-12-10' });
    });

    it('rejects an unknown gender and keeps the old one', async () => {
      const created = await service.create(input());

      await expectBadRequest(
        service.update(created.id, { genderId: MISSING_ID }),
        PATIENT_ERROR_CODES.genderNotFound,
      );
      await expect(
        repository.findOneByOrFail({ id: created.id }),
      ).resolves.toMatchObject({ genderId: femaleId });
    });

    it('throws not found for an unknown id', async () => {
      await expect(
        service.update(MISSING_ID, { firstName: 'Nobody' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes the patient', async () => {
      const created = await service.create(input());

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
  });

  describe('list', () => {
    beforeEach(async () => {
      await service.create(
        input({
          firstName: 'Ada',
          lastName: 'Lovelace',
          dateOfBirth: '1815-12-10',
          phone: '+44 (20) 100-0',
          email: 'ada@example.com',
        }),
      );
      await service.create(
        input({
          firstName: 'Grace',
          lastName: 'Hopper',
          middleName: null,
          dateOfBirth: '1906-12-09',
          phone: '+1 200',
          email: 'grace@example.com',
        }),
      );
      await service.create(
        input({
          firstName: 'Alan',
          lastName: 'Turing',
          middleName: 'Mathison',
          dateOfBirth: null,
          genderId: maleId,
          phone: null,
          email: 'alan_t@example.com',
        }),
      );
    });

    it('sorts by last name, then first name', async () => {
      await expect(names()).resolves.toEqual(['Grace', 'Ada', 'Alan']);
      await expect(names({ order: 'desc' })).resolves.toEqual([
        'Alan',
        'Ada',
        'Grace',
      ]);
    });

    it('sorts by date of birth with unknown dates last', async () => {
      await expect(names({ orderBy: 'dateOfBirth' })).resolves.toEqual([
        'Ada',
        'Grace',
        'Alan',
      ]);
      await expect(
        names({ orderBy: 'dateOfBirth', order: 'desc' }),
      ).resolves.toEqual(['Grace', 'Ada', 'Alan']);
    });

    it('sorts by creation time', async () => {
      await expect(names({ orderBy: 'createdAt' })).resolves.toEqual([
        'Ada',
        'Grace',
        'Alan',
      ]);
    });

    it.each([
      ['a first name, any case', 'gRACE', ['Grace']],
      ['a middle name', 'mathison', ['Alan']],
      ['a full name', 'Ada Lovelace', ['Ada']],
      ['a full name, last name first', 'Turing Alan', ['Alan']],
      ['first, middle and last name', 'Alan Mathison Turing', ['Alan']],
      ['last, first and middle name', 'Turing Alan Mathison', ['Alan']],
      ['a phone fragment', '+1 2', ['Grace']],
      ['phone digits, typed without spacing', '+44201000', ['Ada']],
      ['phone digits, typed with other spacing', '20 1000', ['Ada']],
      ['an email fragment', 'grace@', ['Grace']],
      ['a LIKE wildcard as itself', '_', ['Alan']],
      ['nothing', 'nobody', []],
    ])('searches by %s', async (_case, search, expected) => {
      await expect(names({ search })).resolves.toEqual(expected);
    });

    it('filters by gender', async () => {
      await expect(names({ genderId: maleId })).resolves.toEqual(['Alan']);
    });

    it('returns one page with the total', async () => {
      const page = await service.list({ ...listDefaults, limit: 2, offset: 1 });

      expect(page.items.map((patient) => patient.firstName)).toEqual([
        'Ada',
        'Alan',
      ]);
      expect(page).toMatchObject({ total: 3, limit: 2, offset: 1 });
    });
  });

  describe('searchSource', () => {
    beforeEach(async () => {
      await service.create(input({ firstName: 'Ada', lastName: 'Lovelace' }));
      await service.create(
        input({
          firstName: 'Grace',
          lastName: 'Hopper',
          middleName: null,
          dateOfBirth: '1906-12-09',
          phone: '+1 200',
        }),
      );
      await service.create(
        input({ firstName: 'Alan', lastName: 'Turing', phone: null }),
      );
    });

    async function sourceNames(search?: string, limit = 20) {
      const items = await service.searchSource({ search, limit });
      return items.map((patient) => patient.firstName);
    }

    it('returns only the source fields', async () => {
      const [grace] = await service.searchSource({
        search: 'grace',
        limit: 20,
      });

      expect(grace).toEqual({
        id: expect.any(String),
        firstName: 'Grace',
        lastName: 'Hopper',
        middleName: null,
        dateOfBirth: '1906-12-09',
        phone: '+1 200',
      });
    });

    it('sorts by last name, then first name', async () => {
      await expect(sourceNames()).resolves.toEqual(['Grace', 'Ada', 'Alan']);
    });

    it('searches as the list does', async () => {
      await expect(sourceNames('turing alan')).resolves.toEqual(['Alan']);
      await expect(sourceNames('+1 2')).resolves.toEqual(['Grace']);
      await expect(sourceNames('nobody')).resolves.toEqual([]);
    });

    it('returns at most the limit', async () => {
      await expect(sourceNames(undefined, 2)).resolves.toEqual([
        'Grace',
        'Ada',
      ]);
    });
  });

  describe('findSourceByIds', () => {
    it('returns the source of the patients that exist', async () => {
      const ada = await service.create(input());
      const grace = await service.create(
        input({ firstName: 'Grace', lastName: 'Hopper' }),
      );
      await service.create(input({ firstName: 'Alan', lastName: 'Turing' }));

      const found = await service.findSourceByIds([
        ada.id,
        grace.id,
        MISSING_ID,
      ]);

      expect(found).toHaveLength(2);
      expect(found).toContainEqual({
        id: ada.id,
        firstName: 'Ada',
        lastName: 'Lovelace',
        middleName: 'Augusta',
        dateOfBirth: '1815-12-10',
        phone: '+44 20 7946 0000',
      });
      expect(found.map((patient) => patient.id)).toContain(grace.id);
    });

    it('returns nothing for no ids', async () => {
      await expect(service.findSourceByIds([])).resolves.toEqual([]);
    });
  });

  describe('countCreatedByDay', () => {
    async function addCreatedAt(createdAt: string) {
      const created = await service.create(input({ email: null }));
      await repository.update(created.id, { createdAt: new Date(createdAt) });
    }

    it('counts patients per clinic calendar day, not per UTC day', async () => {
      // Kiritimati is UTC+14: 09:00 UTC is 23:00 there, 11:00 UTC is past midnight.
      await addCreatedAt('2026-11-23T09:00:00Z');
      await addCreatedAt('2026-11-23T11:00:00Z');
      await addCreatedAt('2026-11-24T05:00:00Z');
      // Before the period on the clinic's clock.
      await addCreatedAt('2026-11-22T09:00:00Z');

      const counts = await service.countCreatedByDay({
        from: '2026-11-23',
        to: '2026-11-29',
      });

      expect(counts).toEqual([
        { date: '2026-11-23', count: 1 },
        { date: '2026-11-24', count: 2 },
      ]);
    });

    it('returns nothing for a period without new patients', async () => {
      await expect(
        service.countCreatedByDay({ from: '2026-11-23', to: '2026-11-29' }),
      ).resolves.toEqual([]);
    });
  });
});
