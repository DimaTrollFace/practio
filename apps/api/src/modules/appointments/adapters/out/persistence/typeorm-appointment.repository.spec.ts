import 'reflect-metadata';
import { setTimeout as sleep } from 'node:timers/promises';
import { AppointmentStatus } from '@practio/appointments';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ClsTransactionRunner } from '../../../../../shared/database/cls-transaction-runner';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { GenderOrmEntity } from '../../../../genders/gender.orm-entity';
import { PatientOrmEntity } from '../../../../patients/patient.orm-entity';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import { NewAppointment } from '../../../application/ports/out/appointment.repository';
import { AppointmentOrmEntity } from './appointment.orm-entity';
import { TypeOrmAppointmentRepository } from './typeorm-appointment.repository';

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const PATIENT_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_EMPLOYEE_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_PATIENT_ID = '44444444-4444-4444-8444-444444444444';
const DATABASE = 'practio_test_appointments';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const at = (hours: number, minutes = 0) => hours * 60 + minutes;
// Long enough for a blocked read to show up as still waiting.
const WAIT_MS = 300;

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });

  return { promise, resolve };
}

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

function newAppointment(
  overrides: Partial<NewAppointment> = {},
): NewAppointment {
  return {
    patientId: PATIENT_ID,
    employeeId: EMPLOYEE_ID,
    date: '2026-11-23',
    start: at(10),
    end: at(10, 30),
    status: AppointmentStatus.Scheduled,
    reason: null,
    notes: null,
    cancellationReason: null,
    ...overrides,
  };
}

describe('TypeOrmAppointmentRepository', () => {
  let dataSource: DataSource;
  let rows: Repository<AppointmentOrmEntity>;
  let repository: TypeOrmAppointmentRepository;
  let runner: ClsTransactionRunner;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [
        AppointmentOrmEntity,
        PatientOrmEntity,
        GenderOrmEntity,
        UserOrmEntity,
      ],
      // A database of its own, rebuilt each run.
      dropSchema: true,
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    // Appointments point at a user and a patient (foreign keys).
    await dataSource.getRepository(UserOrmEntity).save(
      [EMPLOYEE_ID, OTHER_EMPLOYEE_ID].map((id) => ({
        id,
        email: `${id}@example.com`,
        passwordHash: 'hash',
      })),
    );
    await dataSource.getRepository(PatientOrmEntity).save([
      { id: PATIENT_ID, firstName: 'Ada', lastName: 'Lovelace' },
      { id: OTHER_PATIENT_ID, firstName: 'Alan', lastName: 'Turing' },
    ]);
    rows = dataSource.getRepository(AppointmentOrmEntity);
    const txHost = await createTransactionHost(dataSource);
    repository = new TypeOrmAppointmentRepository(txHost);
    runner = new ClsTransactionRunner(txHost);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await rows.clear();
  });

  it('creates an appointment and reads every field back', async () => {
    const details = newAppointment({
      start: at(9, 30),
      end: at(10, 15),
      status: AppointmentStatus.Confirmed,
      reason: 'Back pain',
      notes: 'Second visit',
    });

    const created = await repository.create(details);

    expect(created).toEqual({ ...details, id: expect.stringMatching(UUID) });
    await expect(repository.findById(created.id)).resolves.toEqual(created);
    await expect(
      rows.findOneByOrFail({ id: created.id }),
    ).resolves.toMatchObject({ startTime: '09:30:00', endTime: '10:15:00' });
  });

  it('lists the period by date, then start, both ends included', async () => {
    const create = (date: string, start: number) =>
      repository.create(newAppointment({ date, start, end: start + 30 }));
    await create('2026-11-29', at(9));
    await create('2026-11-23', at(14));
    await create('2026-11-23', at(9));
    await create('2026-11-22', at(9));
    await create('2026-11-30', at(9));

    const listed = await repository.listInPeriod({
      from: '2026-11-23',
      to: '2026-11-29',
    });

    expect(listed.map(({ date, start }) => [date, start])).toEqual([
      ['2026-11-23', at(9)],
      ['2026-11-23', at(14)],
      ['2026-11-29', at(9)],
    ]);
  });

  it("lists the date's blocking appointments of the employee or the patient", async () => {
    const create = (overrides: Partial<NewAppointment>) =>
      repository.create(newAppointment(overrides));
    const others = {
      employeeId: OTHER_EMPLOYEE_ID,
      patientId: OTHER_PATIENT_ID,
    };
    const withPatient = await create({
      ...others,
      patientId: PATIENT_ID,
      start: at(14),
      end: at(15),
    });
    const withEmployee = await create({
      ...others,
      employeeId: EMPLOYEE_ID,
      start: at(9),
      end: at(10),
    });
    const excluded = await create({ start: at(11), end: at(12) });
    await create({ status: AppointmentStatus.Cancelled });
    await create({ status: AppointmentStatus.NoShow });
    await create({ date: '2026-11-24' });
    await create(others);

    const listed = await repository.listBlockingOn({
      date: '2026-11-23',
      employeeId: EMPLOYEE_ID,
      patientId: PATIENT_ID,
      excludeId: excluded.id,
    });

    expect(listed.map(({ id }) => id)).toEqual([
      withEmployee.id,
      withPatient.id,
    ]);
    await expect(
      repository.listBlockingOn({
        date: '2026-11-23',
        employeeId: EMPLOYEE_ID,
        patientId: PATIENT_ID,
      }),
    ).resolves.toHaveLength(3);
  });

  it('updates and deletes', async () => {
    const created = await repository.create(newAppointment());

    const changed = {
      ...created,
      status: AppointmentStatus.Cancelled,
      cancellationReason: 'Patient called',
      end: at(11),
    };
    await expect(repository.update(changed)).resolves.toEqual(changed);
    await expect(repository.findById(created.id)).resolves.toEqual(changed);

    await expect(repository.delete(created.id)).resolves.toBe(true);
    await expect(repository.delete(created.id)).resolves.toBe(false);
    await expect(repository.findById(created.id)).resolves.toBeNull();
    await expect(repository.update(changed)).resolves.toBeNull();
  });

  describe('findByIdForUpdate', () => {
    it('makes a second locked read wait for the first transaction, then see its write', async () => {
      const created = await repository.create(newAppointment());
      const events: string[] = [];
      const locked = deferred();
      const release = deferred();

      const first = runner.run(async () => {
        const current = await repository.findByIdForUpdate(created.id);
        if (!current) throw new Error('the appointment is missing');
        events.push('first locked');
        locked.resolve();
        await release.promise;
        await repository.update({
          ...current,
          status: AppointmentStatus.Confirmed,
        });
        events.push('first done');
      });
      await locked.promise;

      const second = runner.run(async () => {
        const current = await repository.findByIdForUpdate(created.id);
        events.push('second locked');
        return current;
      });
      await sleep(WAIT_MS);
      expect(events).toEqual(['first locked']);

      release.resolve();
      const [, read] = await Promise.all([first, second]);

      expect(events).toEqual(['first locked', 'first done', 'second locked']);
      expect(read).toMatchObject({ status: AppointmentStatus.Confirmed });
    });

    it('finds nothing once a locked delete commits', async () => {
      const created = await repository.create(newAppointment());

      await runner.run(async () => {
        await repository.findByIdForUpdate(created.id);
        await repository.delete(created.id);
      });

      await expect(
        runner.run(() => repository.findByIdForUpdate(created.id)),
      ).resolves.toBeNull();
    });

    // Outside a transaction the lock would be released at once.
    it('refuses to run outside a transaction', async () => {
      const created = await repository.create(newAppointment());

      await expect(repository.findByIdForUpdate(created.id)).rejects.toThrow(
        'must run inside a transaction',
      );
    });
  });

  it('enforces the time check in the database', async () => {
    await expect(
      rows.insert({
        patientId: PATIENT_ID,
        employeeId: EMPLOYEE_ID,
        date: '2026-11-23',
        startTime: '18:00',
        endTime: '09:00',
      }),
    ).rejects.toBeInstanceOf(QueryFailedError);
  });

  it('keeps the patient and the employee while they have appointments', async () => {
    await repository.create(newAppointment());

    await expect(
      dataSource.getRepository(PatientOrmEntity).delete({ id: PATIENT_ID }),
    ).rejects.toBeInstanceOf(QueryFailedError);
    await expect(
      dataSource.getRepository(UserOrmEntity).delete({ id: EMPLOYEE_ID }),
    ).rejects.toBeInstanceOf(QueryFailedError);
  });
});
