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
import { GenderOrmEntity } from '../modules/genders/gender.orm-entity';
import { PatientOrmEntity } from '../modules/patients/patient.orm-entity';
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
const DEMO_GENDERS = ['Male', 'Female', 'Other'];

interface DemoPatient {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string | null;
}

// Matched by first and last name, so seeding twice adds nobody.
const DEMO_PATIENTS: DemoPatient[] = [
  {
    firstName: 'Olena',
    lastName: 'Kovalenko',
    dateOfBirth: '1988-03-14',
    gender: 'Female',
    phone: '+380 67 123 4567',
    email: 'olena.kovalenko@example.com',
  },
  {
    firstName: 'Taras',
    lastName: 'Shevchuk',
    dateOfBirth: '1975-11-02',
    gender: 'Male',
    phone: '+380 50 765 4321',
    email: null,
  },
  {
    firstName: 'Iryna',
    lastName: 'Bondar',
    dateOfBirth: '2012-07-21',
    gender: 'Female',
    phone: '+380 93 555 0101',
    email: 'bondar.family@example.com',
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
      GenderOrmEntity,
      PatientOrmEntity,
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

    const genders = dataSource.getRepository(GenderOrmEntity);
    const genderIds = new Map<string, string>();
    for (const title of DEMO_GENDERS) {
      const gender =
        (await genders.findOneBy({ title })) ??
        (await genders.save(genders.create({ title })));
      genderIds.set(title, gender.id);
    }
    console.log(`Genders ready: ${DEMO_GENDERS.join(', ')}`);

    const patients = dataSource.getRepository(PatientOrmEntity);
    for (const { gender, ...demo } of DEMO_PATIENTS) {
      const existing = await patients.findOneBy({
        firstName: demo.firstName,
        lastName: demo.lastName,
      });
      await patients.save(
        patients.merge(existing ?? patients.create(), {
          ...demo,
          genderId: genderIds.get(gender) ?? null,
        }),
      );
    }
    console.log(`Demo patients ready: ${DEMO_PATIENTS.length}`);
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
