import type { DataSourceOptions } from 'typeorm';
import { ENTITIES } from './entities';
import { MIGRATIONS } from './migrations';

type PostgresDataSourceOptions = Extract<
  DataSourceOptions,
  { type: 'postgres' }
>;

// The connection the app, the migration CLI and the seed share. Reads
// process.env when called, so call it after .env is loaded.
export function createDataSourceOptions(): PostgresDataSourceOptions {
  const host = process.env.DB_HOST ?? 'localhost';
  const port = Number(process.env.DB_PORT ?? 5432);
  const username = process.env.DB_USER ?? 'practio';
  const password = process.env.DB_PASSWORD ?? 'practio';
  const database = process.env.DB_NAME ?? 'practio';

  return {
    type: 'postgres',
    host,
    port,
    username,
    password,
    database,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    // Migrations own the schema; TypeORM never changes it on its own.
    synchronize: false,
    // A failed migration rolls back alone; the ones before it stay applied.
    migrationsTransactionMode: 'each',
  };
}
