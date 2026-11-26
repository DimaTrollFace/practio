import { base, en, Faker } from '@faker-js/faker';
import { formatTime } from '@practio/dates';
import { createRandomTools } from './random';

export interface DemoPatient {
  firstName: string;
  lastName: string;
  middleName?: string | null;
  dateOfBirth: string | null;
  /** A title from DEMO_GENDERS, or null when not stated. */
  gender: string | null;
  phone: string | null;
  email: string | null;
  address?: string | null;
  notes?: string | null;
}

// Matched by first and last name, so seeding twice adds nobody.
export const DEMO_PATIENTS: DemoPatient[] = [
  {
    firstName: 'Emily',
    lastName: 'Carter',
    dateOfBirth: '1988-03-14',
    gender: 'Female',
    phone: '(555) 201-4567',
    email: 'emily.carter@example.com',
  },
  {
    firstName: 'James',
    lastName: 'Walker',
    dateOfBirth: '1975-11-02',
    gender: 'Male',
    phone: '(555) 765-4321',
    email: null,
  },
  {
    firstName: 'Lily',
    lastName: 'Bennett',
    dateOfBirth: '2012-07-21',
    gender: 'Female',
    phone: '(555) 555-0101',
    email: 'bennett.family@example.com',
  },
];

const GENERATED_PATIENTS_COUNT = 300;

// A fixed seed and reference date give the same patients on every run, so
// the name-matching upsert never duplicates them. Faker's output may change
// between its versions, so the package is pinned to an exact version.
const PATIENTS_FAKER_SEED = 20261121;
// Birth dates count back from here, not from today.
const BIRTH_DATE_REFERENCE = new Date('2026-01-01T00:00:00Z');
const OLDEST_PATIENT_AGE = 85;

// Clinic-specific text stays hand-written: Faker would make up filler.
const NOTES = [
  'Allergic to penicillin.',
  'Prefers morning appointments.',
  'Type 2 diabetes, on metformin.',
  'Asthma; carries an inhaler.',
  'Needs reminders by phone, not email.',
  'Hypertension, monitored quarterly.',
];

// About 45% female, 45% male, 5% other, 5% not stated.
function toDemoGender(roll: number): string | null {
  if (roll < 0.45) return 'Female';
  if (roll < 0.9) return 'Male';
  if (roll < 0.95) return 'Other';

  return null;
}
/** When a patient signed up: days before today, at a clinic wall-clock time. */
export interface DemoSignUp {
  daysAgo: number;
  /** `HH:mm` */
  time: string;
}

// Its own seed, so sign-up dates can change without changing the patients.
const SIGN_UPS_RANDOM_SEED = 20261127;
// About a third signed up in the last 90 days, the rest over the year before,
// so the dashboard's new patients chart has data in any recent period.
const RECENT_SIGN_UP_SHARE = 1 / 3;
const RECENT_SIGN_UP_DAYS = 90;
const OLDEST_SIGN_UP_DAYS = 365;
// Sign-ups happen in opening hours, 08:00 to 19:00, on 5-minute marks.
const FIRST_SIGN_UP_MINUTE = 8 * 60;
const SIGN_UP_MINUTE_STEPS = (11 * 60) / 5;

/** One sign-up per patient of listDemoPatients, in the same order. */
export function listDemoSignUps(count: number): DemoSignUp[] {
  const { random, checkIsChosen } = createRandomTools(SIGN_UPS_RANDOM_SEED);
  const olderSpan = OLDEST_SIGN_UP_DAYS - RECENT_SIGN_UP_DAYS;

  return Array.from({ length: count }, () => {
    const isRecent = checkIsChosen(RECENT_SIGN_UP_SHARE);
    // From yesterday: a sign-up later today would lie in the future.
    const recentDaysAgo = 1 + Math.floor(random() * (RECENT_SIGN_UP_DAYS - 1));
    const olderDaysAgo = RECENT_SIGN_UP_DAYS + Math.floor(random() * olderSpan);
    const daysAgo = isRecent ? recentDaysAgo : olderDaysAgo;
    const step = Math.floor(random() * SIGN_UP_MINUTE_STEPS);
    const time = formatTime(FIRST_SIGN_UP_MINUTE + step * 5);

    return { daysAgo, time };
  });
}

// The fixed patients first, then the generated ones.
export function listDemoPatients(): DemoPatient[] {
  const generated = generateDemoPatients(GENERATED_PATIENTS_COUNT);

  return [...DEMO_PATIENTS, ...generated];
}

type Sex = 'female' | 'male';

export function generateDemoPatients(count: number): DemoPatient[] {
  // An instance of its own, so seeding it touches no shared Faker state.
  const faker = new Faker({ locale: [en, base] });
  faker.seed(PATIENTS_FAKER_SEED);
  const checkIsChosen = (probability: number) =>
    faker.datatype.boolean({ probability });

  const taken = new Set(
    DEMO_PATIENTS.map((patient) => `${patient.firstName} ${patient.lastName}`),
  );
  const result: DemoPatient[] = [];

  while (result.length < count) {
    const gender = toDemoGender(faker.number.float());
    const sex = pickSex({ gender, checkIsChosen });
    const firstName = faker.person.firstName(sex);
    const lastName = faker.person.lastName();
    const key = `${firstName} ${lastName}`;
    if (taken.has(key)) continue;
    taken.add(key);

    const birthDate = faker.date.birthdate({
      mode: 'age',
      min: 0,
      max: OLDEST_PATIENT_AGE,
      refDate: BIRTH_DATE_REFERENCE,
    });
    const knownBirthDate = birthDate.toISOString().slice(0, 10);
    const fullEmail = faker.internet.email({
      firstName,
      lastName,
      provider: 'example.com',
    });
    const fullAddress = `${faker.location.streetAddress()}, ${faker.location.city()}`;

    const middleName = checkIsChosen(0.3) ? faker.person.middleName(sex) : null;
    const dateOfBirth = checkIsChosen(0.95) ? knownBirthDate : null;
    const phone = checkIsChosen(0.9)
      ? faker.phone.number({ style: 'national' })
      : null;
    const email = checkIsChosen(0.6) ? fullEmail.toLowerCase() : null;
    const address = checkIsChosen(0.5) ? fullAddress : null;
    const notes = checkIsChosen(0.15)
      ? faker.helpers.arrayElement(NOTES)
      : null;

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

interface PickSexInput {
  gender: string | null;
  checkIsChosen: (probability: number) => boolean;
}

// Names follow the gender; Other and not stated get either.
function pickSex({ gender, checkIsChosen }: PickSexInput): Sex {
  if (gender === 'Female') return 'female';
  if (gender === 'Male') return 'male';

  const isFemale = checkIsChosen(0.5);
  if (isFemale) return 'female';

  return 'male';
}
