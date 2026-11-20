import 'reflect-metadata';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ensureDatabase } from '@practio/testing-db';
import { Column, DataSource, Entity, PrimaryColumn } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ClsTransactionRunner } from './cls-transaction-runner';
import { createTransactionHost } from './testing/create-transaction-host';

// A database of its own, so other suites' truncates don't race this one.
const DATABASE = 'practio_test_transaction_runner';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

@Entity('transaction_runner_probe')
class ProbeOrmEntity {
  @PrimaryColumn('text')
  name!: string;

  @Column('int')
  value!: number;
}

class Boom extends Error {}

describe('ClsTransactionRunner', () => {
  let dataSource: DataSource;
  let txHost: TransactionHost<TransactionalAdapterTypeOrm>;
  let runner: ClsTransactionRunner;

  // Writes through the ambient manager, the way persistence adapters do.
  const write = (name: string) =>
    txHost.tx.getRepository(ProbeOrmEntity).insert({ name, value: 1 });
  const names = async () =>
    (
      await dataSource
        .getRepository(ProbeOrmEntity)
        .find({ order: { name: 'ASC' } })
    ).map((row) => row.name);

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [ProbeOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    txHost = await createTransactionHost(dataSource);
    runner = new ClsTransactionRunner(txHost);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE transaction_runner_probe');
  });

  it('commits the writes and returns the result when work resolves', async () => {
    const result = await runner.run(async () => {
      await write('a');
      await write('b');

      return 'done';
    });

    expect(result).toBe('done');
    await expect(names()).resolves.toEqual(['a', 'b']);
  });

  it('rolls back every write and rethrows when work throws', async () => {
    await expect(
      runner.run(async () => {
        await write('a');
        throw new Boom();
      }),
    ).rejects.toBeInstanceOf(Boom);

    await expect(names()).resolves.toEqual([]);
  });

  it('joins the outer transaction from a nested run', async () => {
    await expect(
      runner.run(async () => {
        await runner.run(() => write('inner'));
        await write('outer');
        throw new Boom();
      }),
    ).rejects.toBeInstanceOf(Boom);

    await expect(names()).resolves.toEqual([]);
  });

  it('writes outside a transaction when no run is active', async () => {
    expect(txHost.isTransactionActive()).toBe(false);

    await write('a');

    await expect(names()).resolves.toEqual(['a']);
  });
});
