import 'reflect-metadata';
import { setTimeout as sleep } from 'node:timers/promises';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ClsTransactionRunner } from '../../../../../shared/database/cls-transaction-runner';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { BookingLockKeys } from '../../../application/ports/out/appointment-booking-lock';
import { PostgresAppointmentBookingLock } from './postgres-appointment-booking-lock';

// A database of its own, so other suites don't share its connections.
const DATABASE = 'practio_test_appointment_booking_lock';
const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_EMPLOYEE_ID = '22222222-2222-4222-8222-222222222222';
const PATIENT_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_PATIENT_ID = '44444444-4444-4444-8444-444444444444';
// Long enough for a blocked lock to show up as still waiting.
const WAIT_MS = 300;

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

const keys = ({
  employeeIds = [],
  patientIds = [],
}: Partial<BookingLockKeys>): BookingLockKeys => ({ employeeIds, patientIds });

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });

  return { promise, resolve };
}

describe('PostgresAppointmentBookingLock', () => {
  let dataSource: DataSource;
  let runner: ClsTransactionRunner;
  let bookingLock: PostgresAppointmentBookingLock;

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
    bookingLock = new PostgresAppointmentBookingLock(txHost);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  // Starts a transaction that takes the locks and holds them until release()
  // is called.
  async function holdLock(held: BookingLockKeys, events: string[]) {
    const locked = deferred();
    const release = deferred();
    const done = runner.run(async () => {
      await bookingLock.lock(held);
      events.push('first locked');
      locked.resolve();
      await release.promise;
      events.push('first done');
    });
    await locked.promise;

    return { release: release.resolve, done };
  }

  it.each([
    ['employee', keys({ employeeIds: [EMPLOYEE_ID] })],
    ['patient', keys({ patientIds: [PATIENT_ID] })],
  ])(
    'makes a second booking of the same %s wait for the first to end',
    async (_label, shared) => {
      const events: string[] = [];
      const first = await holdLock(
        keys({ employeeIds: [EMPLOYEE_ID], patientIds: [PATIENT_ID] }),
        events,
      );

      const second = runner.run(async () => {
        await bookingLock.lock(shared);
        events.push('second locked');
      });
      await sleep(WAIT_MS);
      expect(events).toEqual(['first locked']);

      first.release();
      await Promise.all([first.done, second]);
      expect(events).toEqual(['first locked', 'first done', 'second locked']);
    },
  );

  it('does not block a booking of another employee and patient', async () => {
    const events: string[] = [];
    const first = await holdLock(
      keys({ employeeIds: [EMPLOYEE_ID], patientIds: [PATIENT_ID] }),
      events,
    );

    await runner.run(async () => {
      await bookingLock.lock(
        keys({
          employeeIds: [OTHER_EMPLOYEE_ID],
          patientIds: [OTHER_PATIENT_ID],
        }),
      );
      events.push('second locked');
    });
    expect(events).toEqual(['first locked', 'second locked']);

    first.release();
    await first.done;
  });

  it('does not deadlock when two bookings list the same ids in opposite order', async () => {
    const both = [EMPLOYEE_ID, OTHER_EMPLOYEE_ID];

    await Promise.all([
      runner.run(() => bookingLock.lock(keys({ employeeIds: both }))),
      runner.run(() =>
        bookingLock.lock(keys({ employeeIds: [...both].reverse() })),
      ),
    ]);
  });

  it('accepts the same id twice', async () => {
    await runner.run(() =>
      bookingLock.lock(keys({ employeeIds: [EMPLOYEE_ID, EMPLOYEE_ID] })),
    );
  });

  it('refuses to lock outside a transaction', async () => {
    await expect(
      bookingLock.lock(keys({ employeeIds: [EMPLOYEE_ID] })),
    ).rejects.toThrow('inside a transaction');
  });
});
