import { databaseNames, ensureDatabase } from './lib/database.js';

await ensureDatabase(databaseNames.e2e);
