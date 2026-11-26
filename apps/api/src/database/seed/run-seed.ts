import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { createDataSourceOptions } from '../data-source-options';
import { readClinicNow } from './clinic-now';
import { DEMO_CLINIC } from './demo-clinic';
import {
  writeAppointments,
  writeClinic,
  writeGenders,
  writePatients,
  writeSchedules,
  writeUsers,
} from './seed-steps';

// Same files as the API, so the seed writes to the database the API reads.
for (const path of ['apps/api/.env', '.env']) {
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed when NODE_ENV is production');
  }

  const dataSource = new DataSource(createDataSourceOptions());
  await dataSource.initialize();

  try {
    // Seeding a fresh database needs the tables, so bring the schema up to
    // date first. Already applied migrations are skipped.
    await dataSource.runMigrations();

    // One transaction: a failed step leaves the database as it was.
    const now = readClinicNow(DEMO_CLINIC.timeZone);
    await dataSource.transaction(async (manager) => {
      await writeUsers(manager);
      await writeClinic(manager);
      const genderIds = await writeGenders(manager);
      await writePatients({ manager, genderIds, now });
      await writeSchedules({ manager, now });
      await writeAppointments({ manager, now });
    });
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
