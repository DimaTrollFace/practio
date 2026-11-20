import 'reflect-metadata';
import { setTimeout as sleep } from 'node:timers/promises';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ClsTransactionRunner } from '../../../../../shared/database/cls-transaction-runner';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { PostgresEmployeeScheduleLock } from './postgres-employee-schedule-lock';

// A database of its own, so other suites don't share its connections.
const DATABASE = 'practio_test_employee_schedule_lock';
const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_EMPLOYEE_ID = '22222222-2222-4222-8222-222222222222';
// Long enough for a blocked lock to show up as still waiting.
const WAIT_MS = 300;

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });

  return { promise, resolve };
}

describe('PostgresEmployeeScheduleLock', () => {
  let dataSource: DataSource;
  let runner: ClsTransactionRunner;
  let scheduleLock: PostgresEmployeeScheduleLock;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      logging: false,
    });
    await dataSource.initialize();
    const txHost = await createTransactionHost(dataSource);
    runner = new ClsTransactionRunner(txHost);
    scheduleLock = new PostgresEmployeeScheduleLock(txHost);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  // Starts a transaction that takes the employee's lock and holds it until
  // release() is called.
  async function holdLock(employeeId: string, events: string[]) {
    const locked = deferred();
    const release = deferred();
    const done = runner.run(async () => {
      await scheduleLock.lock(employeeId);
      events.push('first locked');
      locked.resolve();
      await release.promise;
      events.push('first done');
    });
    await locked.promise;

    return { release: release.resolve, done };
  }

  it('makes a second transaction for the same employee wait for the first to end', async () => {
    const events: string[] = [];
    const first = await holdLock(EMPLOYEE_ID, events);

    const second = runner.run(async () => {
      await scheduleLock.lock(EMPLOYEE_ID);
      events.push('second locked');
    });
    await sleep(WAIT_MS);
    expect(events).toEqual(['first locked']);

    first.release();
    await Promise.all([first.done, second]);
    expect(events).toEqual(['first locked', 'first done', 'second locked']);
  });

  it('does not block a transaction for another employee', async () => {
    const events: string[] = [];
    const first = await holdLock(EMPLOYEE_ID, events);

    await runner.run(async () => {
      await scheduleLock.lock(OTHER_EMPLOYEE_ID);
      events.push('second locked');
    });
    expect(events).toEqual(['first locked', 'second locked']);

    first.release();
    await first.done;
  });

  it('refuses to lock outside a transaction', async () => {
    await expect(scheduleLock.lock(EMPLOYEE_ID)).rejects.toThrow(
      'inside a transaction',
    );
  });
});
