import type { DataSourceOptions } from 'typeorm';
import { validateDatabaseEnvironment } from '../shared/config/environment';
import { ENTITIES } from './entities';
import { MIGRATIONS } from './migrations';

type PostgresDataSourceOptions = Extract<
  DataSourceOptions,
  { type: 'postgres' }
>;

// The connection the app, the migration CLI and the seed share. Reads
// process.env when called, so call it after .env is loaded. Checks the DB_*
// variables against the same schema as the app, since the CLI and the seed
// run outside Nest.
export function createDataSourceOptions(): PostgresDataSourceOptions {
  const environment = validateDatabaseEnvironment(process.env);
  const host = environment.DB_HOST;
  const port = environment.DB_PORT;
  const username = environment.DB_USER;
  const password = environment.DB_PASSWORD;
  const database = environment.DB_NAME;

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
