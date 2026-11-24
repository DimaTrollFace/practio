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
  middleName?: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  address?: string | null;
  notes?: string | null;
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

// Pools for the generated patients. Surnames have one form for both genders,
// so a name never contradicts its gender.
const FEMALE_FIRST_NAMES = [
  'Anna',
  'Oksana',
  'Kateryna',
  'Natalia',
  'Yulia',
  'Svitlana',
  'Mariia',
  'Tetiana',
  'Halyna',
  'Viktoriia',
  'Daryna',
  'Sofiia',
  'Khrystyna',
  'Larysa',
  'Nadiia',
  'Alina',
  'Zoriana',
  'Ivanna',
  'Liudmyla',
  'Solomiia',
];
const MALE_FIRST_NAMES = [
  'Andrii',
  'Oleksandr',
  'Dmytro',
  'Serhii',
  'Mykola',
  'Ivan',
  'Yurii',
  'Vasyl',
  'Petro',
  'Bohdan',
  'Maksym',
  'Roman',
  'Volodymyr',
  'Ihor',
  'Ostap',
  'Yaroslav',
  'Artem',
  'Denys',
  'Stepan',
  'Hryhorii',
];
const FEMALE_MIDDLE_NAMES = [
  'Andriivna',
  'Oleksandrivna',
  'Mykolaivna',
  'Ivanivna',
  'Petrivna',
  'Vasylivna',
  'Serhiivna',
  'Yuriivna',
];
const MALE_MIDDLE_NAMES = [
  'Andriiovych',
  'Oleksandrovych',
  'Mykolaiovych',
  'Ivanovych',
  'Petrovych',
  'Vasylovych',
  'Serhiiovych',
  'Yuriiovych',
];
const LAST_NAMES = [
  'Melnyk',
  'Tkachenko',
  'Savchuk',
  'Kravchenko',
  'Boiko',
  'Moroz',
  'Lysenko',
  'Marchenko',
  'Rudenko',
  'Polishchuk',
  'Kovalchuk',
  'Tkachuk',
  'Oliinyk',
  'Shevchenko',
  'Pavlenko',
  'Klymenko',
  'Ponomarenko',
  'Hnatiuk',
  'Romaniuk',
  'Kuzmenko',
  'Levchenko',
  'Karpenko',
  'Vlasenko',
  'Hrytsenko',
  'Danyliuk',
  'Fedorchuk',
  'Ishchenko',
  'Zinchenko',
  'Martyniuk',
  'Prykhodko',
];
const CITIES = ['Kyiv', 'Lviv', 'Odesa', 'Kharkiv', 'Dnipro', 'Vinnytsia'];
const STREETS = [
  'Khreshchatyk St',
  'Shevchenka Blvd',
  'Franka St',
  'Sadova St',
  'Hrushevskoho St',
  'Lesi Ukrainky Ave',
  'Soborna St',
  'Peremohy Ave',
];
const PHONE_CODES = [
  '50',
  '63',
  '66',
  '67',
  '68',
  '73',
  '93',
  '95',
  '96',
  '97',
  '98',
  '99',
];
const NOTES = [
  'Allergic to penicillin.',
  'Prefers morning appointments.',
  'Type 2 diabetes, on metformin.',
  'Asthma; carries an inhaler.',
  'Needs reminders by phone, not email.',
  'Hypertension, monitored quarterly.',
];

// mulberry32: a fixed seed gives the same patients on every run, so the
// name-matching upsert below never duplicates them.
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// About 45% female, 45% male, 5% other, 5% not stated.
function toDemoGender(roll: number): string | null {
  if (roll < 0.45) return 'Female';
  if (roll < 0.9) return 'Male';
  if (roll < 0.95) return 'Other';

  return null;
}

function generateDemoPatients(count: number): DemoPatient[] {
  const random = createRandom(20261121);
  const pick = <T>(items: readonly T[]): T =>
    items[Math.floor(random() * items.length)];
  const checkIsChosen = (probability: number) => random() < probability;
  const digits = (length: number) =>
    Array.from({ length }, () => Math.floor(random() * 10)).join('');
  const pad = (value: number) => String(value).padStart(2, '0');

  const taken = new Set(
    DEMO_PATIENTS.map((patient) => `${patient.firstName} ${patient.lastName}`),
  );
  const result: DemoPatient[] = [];

  while (result.length < count) {
    const roll = random();
    const gender = toDemoGender(roll);
    const isFemale =
      gender === 'Female' || (gender !== 'Male' && checkIsChosen(0.5));
    const firstNames = isFemale ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
    const middleNames = isFemale ? FEMALE_MIDDLE_NAMES : MALE_MIDDLE_NAMES;
    const firstName = pick(firstNames);
    const lastName = pick(LAST_NAMES);
    const key = `${firstName} ${lastName}`;
    if (taken.has(key)) continue;
    taken.add(key);

    const year = 1940 + Math.floor(random() * 84);
    const month = 1 + Math.floor(random() * 12);
    // Up to the 28th, so every month has the day.
    const day = 1 + Math.floor(random() * 28);

    const middleName = checkIsChosen(0.7) ? pick(middleNames) : null;
    const dateOfBirth = checkIsChosen(0.95)
      ? `${year}-${pad(month)}-${pad(day)}`
      : null;
    const phone = checkIsChosen(0.9)
      ? `+380 ${pick(PHONE_CODES)} ${digits(3)} ${digits(4)}`
      : null;
    const email = checkIsChosen(0.6)
      ? `${firstName}.${lastName}@example.com`.toLowerCase()
      : null;
    const house = 1 + Math.floor(random() * 120);
    const address = checkIsChosen(0.5)
      ? `${house} ${pick(STREETS)}, ${pick(CITIES)}`
      : null;
    const notes = checkIsChosen(0.15) ? pick(NOTES) : null;

    result.push({
      firstName,
      lastName,
      middleName,
      dateOfBirth,
      gender,
      phone,
      email,
      address,
      notes,
    });
  }

  return result;
}

const GENERATED_PATIENTS_COUNT = 120;

// Same cost as BcryptPasswordHasher.
const BCRYPT_COST = 10;

for (const path of ['apps/api/.env', '.env']) {
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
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
    const demoPatients = [
      ...DEMO_PATIENTS,
      ...generateDemoPatients(GENERATED_PATIENTS_COUNT),
    ];
    for (const { gender, ...demo } of demoPatients) {
      const existing = await patients.findOneBy({
        firstName: demo.firstName,
        lastName: demo.lastName,
      });
      await patients.save(
        patients.merge(existing ?? patients.create(), {
          ...demo,
          genderId: gender ? (genderIds.get(gender) ?? null) : null,
        }),
      );
    }
    console.log(`Demo patients ready: ${demoPatients.length}`);
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
