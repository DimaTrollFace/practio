import { databaseNames, recreateDatabase } from './lib/database.js';

// Every e2e run starts from an empty database, so it also proves the
// migrations build the whole schema.
await recreateDatabase(databaseNames.e2e);
