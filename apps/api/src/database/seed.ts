import 'reflect-metadata';
import { hash } from 'bcrypt';
import { existsSync } from 'node:fs';
import { Role } from '@practio/permissions';
import { DataSource } from 'typeorm';
import { PasswordResetTokenOrmEntity } from '../modules/auth/adapters/out/persistence/password-reset-token.orm-entity';
import { RefreshSessionOrmEntity } from '../modules/auth/adapters/out/persistence/refresh-session.orm-entity';
import {
  CLINIC_SETTINGS_ID,
  ClinicSettingsOrmEntity,
} from '../modules/clinic-settings/clinic-settings.orm-entity';
import { UserOrmEntity } from '../modules/users/user.orm-entity';

const DEMO_PASSWORD = 'practio';
const DEMO_CLINIC = {
  timeZone: 'Europe/Kyiv',
  title: 'Practio Demo Clinic',
  description: 'Appointments, schedules and patient records for a demo clinic.',
};

interface DemoUser {
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
}

// One account per role, all sharing DEMO_PASSWORD.
const DEMO_USERS: DemoUser[] = [
  {
    email: 'demo@practio.dev',
    firstName: 'Demo',
    lastName: 'Admin',
    role: Role.Admin,
  },
  {
    email: 'doctor@practio.dev',
    firstName: 'Demo',
    lastName: 'Doctor',
    role: Role.Doctor,
  },
  {
    email: 'nurse@practio.dev',
    firstName: 'Demo',
    lastName: 'Nurse',
    role: Role.Nurse,
  },
  {
    email: 'reception@practio.dev',
    firstName: 'Demo',
    lastName: 'Receptionist',
    role: Role.Receptionist,
  },
];
// Same cost as BcryptPasswordHasher.
const BCRYPT_COST = 10;

for (const path of ['apps/api/.env', '.env']) {
  if (existsSync(path)) process.loadEnvFile(path);
}

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed when NODE_ENV is production');
  }

  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER ?? 'practio',
    password: process.env.DB_PASSWORD ?? 'practio',
    database: process.env.DB_NAME ?? 'practio',
    entities: [
      UserOrmEntity,
      RefreshSessionOrmEntity,
      PasswordResetTokenOrmEntity,
      ClinicSettingsOrmEntity,
    ],
    synchronize: true,
  });

  await dataSource.initialize();

  try {
    const users = dataSource.getRepository(UserOrmEntity);
    const passwordHash = await hash(DEMO_PASSWORD, BCRYPT_COST);

    for (const demo of DEMO_USERS) {
      const existing = await users.findOneBy({ email: demo.email });
      await users.save(
        users.merge(existing ?? users.create(), { ...demo, passwordHash }),
      );
      console.log(`Demo ${demo.role} ready: ${demo.email} / ${DEMO_PASSWORD}`);
    }

    await dataSource
      .getRepository(ClinicSettingsOrmEntity)
      .save({ id: CLINIC_SETTINGS_ID, ...DEMO_CLINIC });
    console.log(`Clinic ready: ${DEMO_CLINIC.title} (${DEMO_CLINIC.timeZone})`);
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
