import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../shared/database/testing/create-transaction-host';
import {
  CLINIC_SETTINGS_ID,
  ClinicSettingsOrmEntity,
  DEFAULT_CALENDAR_END_TIME,
  DEFAULT_CALENDAR_START_TIME,
  DEFAULT_CALENDAR_STEP_MINUTES,
  DEFAULT_TIME_ZONE,
  DEFAULT_TITLE,
} from './clinic-settings.orm-entity';
import { ClinicSettingsService } from './clinic-settings.service';

// A database of its own, so other suites' truncates don't race this one.
const DATABASE = 'practio_test_clinic_settings_service';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

describe('ClinicSettingsService', () => {
  let dataSource: DataSource;
  let repository: Repository<ClinicSettingsOrmEntity>;
  let service: ClinicSettingsService;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [ClinicSettingsOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    repository = dataSource.getRepository(ClinicSettingsOrmEntity);
    service = new ClinicSettingsService(
      await createTransactionHost(dataSource),
    );
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE clinic_settings');
  });

  describe('get', () => {
    it('creates the row with defaults when there is none', async () => {
      await expect(service.get()).resolves.toEqual({
        timeZone: DEFAULT_TIME_ZONE,
        title: DEFAULT_TITLE,
        description: '',
        calendarStartTime: DEFAULT_CALENDAR_START_TIME,
        calendarEndTime: DEFAULT_CALENDAR_END_TIME,
        calendarStepMinutes: DEFAULT_CALENDAR_STEP_MINUTES,
        updatedAt: expect.any(Date),
      });
      await expect(repository.count()).resolves.toBe(1);
    });

    it('returns the stored row', async () => {
      await repository.save({
        id: CLINIC_SETTINGS_ID,
        timeZone: 'Europe/Kyiv',
        title: 'Kyiv Clinic',
        description: 'Family clinic in Kyiv.',
      });

      await expect(service.get()).resolves.toMatchObject({
        timeZone: 'Europe/Kyiv',
        title: 'Kyiv Clinic',
        description: 'Family clinic in Kyiv.',
      });
    });

    it('keeps a single row when first called concurrently', async () => {
      await Promise.all([service.get(), service.get(), service.get()]);

      await expect(repository.count()).resolves.toBe(1);
    });
  });

  describe('update', () => {
    it('changes the given fields and keeps a single row', async () => {
      await service.get();

      const changes = {
        timeZone: 'Europe/Warsaw',
        title: 'Warsaw Clinic',
        description: 'Family clinic in Warsaw.',
      };

      await expect(service.update(changes)).resolves.toMatchObject(changes);

      const rows = await repository.find();
      expect(rows).toEqual([
        expect.objectContaining({ id: CLINIC_SETTINGS_ID, ...changes }),
      ]);
    });

    it('creates the row when there is none', async () => {
      await service.update({ timeZone: 'America/New_York' });

      await expect(repository.find()).resolves.toEqual([
        expect.objectContaining({
          id: CLINIC_SETTINGS_ID,
          timeZone: 'America/New_York',
        }),
      ]);
    });

    it('leaves fields that are not given unchanged', async () => {
      await service.update({ timeZone: 'Europe/Kyiv', title: 'Kyiv Clinic' });

      await expect(
        service.update({ description: 'Family clinic in Kyiv.' }),
      ).resolves.toMatchObject({
        timeZone: 'Europe/Kyiv',
        title: 'Kyiv Clinic',
        description: 'Family clinic in Kyiv.',
      });
    });

    it('changes the calendar fields and returns the times as HH:mm', async () => {
      const changes = {
        calendarStartTime: '07:30',
        calendarEndTime: '21:00',
        calendarStepMinutes: 15,
      };

      await expect(service.update(changes)).resolves.toMatchObject(changes);
      await expect(service.get()).resolves.toMatchObject(changes);
    });

    it('checks a single calendar time against the stored other one', async () => {
      await service.update({
        calendarStartTime: '09:00',
        calendarEndTime: '18:00',
      });

      await expect(
        service.update({ calendarEndTime: '19:00' }),
      ).resolves.toMatchObject({
        calendarStartTime: '09:00',
        calendarEndTime: '19:00',
      });
      await expect(
        service.update({ calendarStartTime: '07:00' }),
      ).resolves.toMatchObject({
        calendarStartTime: '07:00',
        calendarEndTime: '19:00',
      });
    });

    it.each([
      { calendarEndTime: DEFAULT_CALENDAR_START_TIME },
      { calendarEndTime: '07:00' },
      { calendarStartTime: DEFAULT_CALENDAR_END_TIME },
      { calendarStartTime: '12:00', calendarEndTime: '11:00' },
    ])(
      'rejects %j, where the end is not after the start, and saves nothing',
      async (changes) => {
        const before = await service.get();

        await expect(
          service.update({ ...changes, title: 'Not saved' }),
        ).rejects.toBeInstanceOf(BadRequestException);
        await expect(service.get()).resolves.toEqual(before);
      },
    );
  });
});
