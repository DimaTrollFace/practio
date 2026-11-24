import 'reflect-metadata';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import { TypeOrmWorkingSlotRepository } from './typeorm-working-slot.repository';
import { WorkingSlotOrmEntity } from './working-slot.orm-entity';

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_EMPLOYEE_ID = '22222222-2222-4222-8222-222222222222';
const DATABASE = 'practio_test_working_slots';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const at = (hours: number, minutes = 0) => hours * 60 + minutes;

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

describe('TypeOrmWorkingSlotRepository', () => {
  let dataSource: DataSource;
  let rows: Repository<WorkingSlotOrmEntity>;
  let repository: TypeOrmWorkingSlotRepository;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [WorkingSlotOrmEntity, UserOrmEntity],
      // A database of its own, rebuilt each run.
      dropSchema: true,
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    // Slots belong to users (a foreign key); these are they.
    await dataSource.getRepository(UserOrmEntity).save(
      [EMPLOYEE_ID, OTHER_EMPLOYEE_ID].map((id) => ({
        id,
        email: `${id}@example.com`,
        passwordHash: 'hash',
      })),
    );
    rows = dataSource.getRepository(WorkingSlotOrmEntity);
    repository = new TypeOrmWorkingSlotRepository(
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

  it('creates a slot and reads its minutes back', async () => {
    const created = await repository.create({
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 3,
      start: at(9, 30),
      end: at(17, 45),
    });

    expect(created).toEqual({
      id: expect.stringMatching(UUID),
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 3,
      start: at(9, 30),
      end: at(17, 45),
    });
    await expect(
      rows.findOneByOrFail({ id: created.id }),
    ).resolves.toMatchObject({
      startTime: '09:30:00',
      endTime: '17:45:00',
    });
  });

  it("lists one employee's slots by day, then start", async () => {
    await repository.create({
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 2,
      start: at(9),
      end: at(12),
    });
    await repository.create({
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 1,
      start: at(14),
      end: at(18),
    });
    await repository.create({
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 1,
      start: at(9),
      end: at(13),
    });
    await repository.create({
      employeeId: OTHER_EMPLOYEE_ID,
      dayOfWeek: 1,
      start: at(8),
      end: at(9),
    });

    const slots = await repository.listByEmployee(EMPLOYEE_ID);

    expect(slots.map(({ dayOfWeek, start }) => [dayOfWeek, start])).toEqual([
      [1, at(9)],
      [1, at(14)],
      [2, at(9)],
    ]);
  });

  it("lists every employee's slots by employee, day, then start", async () => {
    const create = (employeeId: string, dayOfWeek: 1 | 2, start: number) =>
      repository.create({ employeeId, dayOfWeek, start, end: start + 60 });
    await create(OTHER_EMPLOYEE_ID, 1, at(9));
    await create(EMPLOYEE_ID, 2, at(9));
    await create(EMPLOYEE_ID, 1, at(14));
    await create(EMPLOYEE_ID, 1, at(9));

    const slots = await repository.listAll();

    expect(
      slots.map(({ employeeId, dayOfWeek, start }) => [
        employeeId,
        dayOfWeek,
        start,
      ]),
    ).toEqual([
      [EMPLOYEE_ID, 1, at(9)],
      [EMPLOYEE_ID, 1, at(14)],
      [EMPLOYEE_ID, 2, at(9)],
      [OTHER_EMPLOYEE_ID, 1, at(9)],
    ]);
  });

  it('finds, updates and deletes only within the employee', async () => {
    const slot = await repository.create({
      employeeId: EMPLOYEE_ID,
      dayOfWeek: 1,
      start: at(9),
      end: at(13),
    });
    const key = { employeeId: EMPLOYEE_ID, slotId: slot.id };
    const foreignKey = { employeeId: OTHER_EMPLOYEE_ID, slotId: slot.id };

    await expect(repository.findById(foreignKey)).resolves.toBeNull();
    await expect(repository.findById(key)).resolves.toEqual(slot);

    await expect(
      repository.update({ ...slot, dayOfWeek: 5, end: at(14) }),
    ).resolves.toEqual({ ...slot, dayOfWeek: 5, end: at(14) });

    await expect(repository.delete(foreignKey)).resolves.toBe(false);
    await expect(repository.delete(key)).resolves.toBe(true);
    await expect(repository.findById(key)).resolves.toBeNull();
  });

  it('enforces the time and day checks in the database', async () => {
    await expect(
      rows.insert({
        employeeId: EMPLOYEE_ID,
        dayOfWeek: 1,
        startTime: '18:00',
        endTime: '09:00',
      }),
    ).rejects.toBeInstanceOf(QueryFailedError);
    await expect(
      rows.insert({
        employeeId: EMPLOYEE_ID,
        dayOfWeek: 8,
        startTime: '09:00',
        endTime: '18:00',
      }),
    ).rejects.toBeInstanceOf(QueryFailedError);
  });

  it('deletes the slots with their employee', async () => {
    const users = dataSource.getRepository(UserOrmEntity);
    const temporaryId = '33333333-3333-4333-8333-333333333333';
    await users.save({
      id: temporaryId,
      email: `${temporaryId}@example.com`,
      passwordHash: 'hash',
    });
    await repository.create({
      employeeId: temporaryId,
      dayOfWeek: 1,
      start: at(9),
      end: at(18),
    });

    await users.delete({ id: temporaryId });

    await expect(repository.listByEmployee(temporaryId)).resolves.toEqual([]);
  });
});
