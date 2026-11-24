import 'reflect-metadata';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import { TypeOrmWorkingSlotOverrideRepository } from './typeorm-working-slot-override.repository';
import { WorkingSlotOverrideOrmEntity } from './working-slot-override.orm-entity';

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_EMPLOYEE_ID = '22222222-2222-4222-8222-222222222222';
const DATABASE = 'practio_test_working_slot_overrides';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const at = (hours: number, minutes = 0) => hours * 60 + minutes;

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

describe('TypeOrmWorkingSlotOverrideRepository', () => {
  let dataSource: DataSource;
  let rows: Repository<WorkingSlotOverrideOrmEntity>;
  let repository: TypeOrmWorkingSlotOverrideRepository;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [WorkingSlotOverrideOrmEntity, UserOrmEntity],
      // A database of its own, rebuilt each run.
      dropSchema: true,
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    // Overrides belong to users (a foreign key); these are they.
    await dataSource.getRepository(UserOrmEntity).save(
      [EMPLOYEE_ID, OTHER_EMPLOYEE_ID].map((id) => ({
        id,
        email: `${id}@example.com`,
        passwordHash: 'hash',
      })),
    );
    rows = dataSource.getRepository(WorkingSlotOverrideOrmEntity);
    repository = new TypeOrmWorkingSlotOverrideRepository(
      await createTransactionHost(dataSource),
    );
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await rows.clear();
  });

  it('creates an override and reads its date and minutes back', async () => {
    const created = await repository.create({
      employeeId: EMPLOYEE_ID,
      date: '2026-11-21',
      start: at(9, 30),
      end: at(17, 45),
    });

    expect(created).toEqual({
      id: expect.stringMatching(UUID),
      employeeId: EMPLOYEE_ID,
      date: '2026-11-21',
      start: at(9, 30),
      end: at(17, 45),
    });
    await expect(
      rows.findOneByOrFail({ id: created.id }),
    ).resolves.toMatchObject({
      date: '2026-11-21',
      startTime: '09:30:00',
      endTime: '17:45:00',
    });
  });

  it("lists one employee's overrides in the period by date, then start", async () => {
    const create = (employeeId: string, date: string, start: number) =>
      repository.create({ employeeId, date, start, end: start + 60 });
    await create(EMPLOYEE_ID, '2026-11-30', at(9));
    await create(EMPLOYEE_ID, '2026-11-01', at(14));
    await create(EMPLOYEE_ID, '2026-11-01', at(9));
    await create(EMPLOYEE_ID, '2026-10-31', at(9));
    await create(EMPLOYEE_ID, '2026-12-01', at(9));
    await create(OTHER_EMPLOYEE_ID, '2026-11-15', at(9));

    const overrides = await repository.listByEmployee({
      employeeId: EMPLOYEE_ID,
      from: '2026-11-01',
      to: '2026-11-30',
    });

    expect(overrides.map(({ date, start }) => [date, start])).toEqual([
      ['2026-11-01', at(9)],
      ['2026-11-01', at(14)],
      ['2026-11-30', at(9)],
    ]);
  });

  it("lists every employee's overrides in the period by employee, date, then start", async () => {
    const create = (employeeId: string, date: string, start: number) =>
      repository.create({ employeeId, date, start, end: start + 60 });
    await create(OTHER_EMPLOYEE_ID, '2026-11-01', at(9));
    await create(EMPLOYEE_ID, '2026-11-30', at(9));
    await create(EMPLOYEE_ID, '2026-11-01', at(14));
    await create(EMPLOYEE_ID, '2026-11-01', at(9));
    await create(EMPLOYEE_ID, '2026-10-31', at(9));
    await create(OTHER_EMPLOYEE_ID, '2026-12-01', at(9));

    const overrides = await repository.listInPeriod({
      from: '2026-11-01',
      to: '2026-11-30',
    });

    expect(
      overrides.map(({ employeeId, date, start }) => [employeeId, date, start]),
    ).toEqual([
      [EMPLOYEE_ID, '2026-11-01', at(9)],
      [EMPLOYEE_ID, '2026-11-01', at(14)],
      [EMPLOYEE_ID, '2026-11-30', at(9)],
      [OTHER_EMPLOYEE_ID, '2026-11-01', at(9)],
    ]);
  });

  it('finds, updates and deletes only within the employee', async () => {
    const override = await repository.create({
      employeeId: EMPLOYEE_ID,
      date: '2026-11-21',
      start: at(9),
      end: at(13),
    });
    const key = { employeeId: EMPLOYEE_ID, overrideId: override.id };
    const foreignKey = {
      employeeId: OTHER_EMPLOYEE_ID,
      overrideId: override.id,
    };

    await expect(repository.findById(foreignKey)).resolves.toBeNull();
    await expect(repository.findById(key)).resolves.toEqual(override);

    const changed = { ...override, date: '2026-11-22', end: at(14) };
    await expect(repository.update(changed)).resolves.toEqual(changed);
    await expect(repository.findById(key)).resolves.toEqual(changed);

    await expect(repository.delete(foreignKey)).resolves.toBe(false);
    await expect(repository.delete(key)).resolves.toBe(true);
    await expect(repository.findById(key)).resolves.toBeNull();
  });

  it('enforces the time check in the database', async () => {
    await expect(
      rows.insert({
        employeeId: EMPLOYEE_ID,
        date: '2026-11-21',
        startTime: '18:00',
        endTime: '09:00',
      }),
    ).rejects.toBeInstanceOf(QueryFailedError);
  });

  it('deletes the overrides with their employee', async () => {
    const users = dataSource.getRepository(UserOrmEntity);
    const temporaryId = '33333333-3333-4333-8333-333333333333';
    await users.save({
      id: temporaryId,
      email: `${temporaryId}@example.com`,
      passwordHash: 'hash',
    });
    await repository.create({
      employeeId: temporaryId,
      date: '2026-11-21',
      start: at(9),
      end: at(18),
    });

    await users.delete({ id: temporaryId });

    await expect(
      repository.listByEmployee({
        employeeId: temporaryId,
        from: '2026-11-21',
        to: '2026-11-21',
      }),
    ).resolves.toEqual([]);
  });
});
