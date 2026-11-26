import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { createDataSourceOptions } from './data-source-options';

// For the TypeORM CLI only (`npm run db:migrate` and friends). The app builds
// its connection through DatabaseModule.
export default new DataSource(createDataSourceOptions());
