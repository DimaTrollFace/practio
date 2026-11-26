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

const GENERATED_PATIENTS_COUNT = 120;

// A fixed seed gives the same patients on every run, so the name-matching
// upsert never duplicates them.
const PATIENTS_RANDOM_SEED = 20261121;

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

// About 45% female, 45% male, 5% other, 5% not stated.
function toDemoGender(roll: number): string | null {
  if (roll < 0.45) return 'Female';
  if (roll < 0.9) return 'Male';
  if (roll < 0.95) return 'Other';

  return null;
}

// The fixed patients first, then the generated ones.
export function listDemoPatients(): DemoPatient[] {
  const generated = generateDemoPatients(GENERATED_PATIENTS_COUNT);

  return [...DEMO_PATIENTS, ...generated];
}

export function generateDemoPatients(count: number): DemoPatient[] {
  const { random, pick, checkIsChosen, digits } =
    createRandomTools(PATIENTS_RANDOM_SEED);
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
