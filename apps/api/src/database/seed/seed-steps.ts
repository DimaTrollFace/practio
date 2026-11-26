import { hash } from 'bcrypt';
import type { EntityManager } from 'typeorm';
import {
  CLINIC_SETTINGS_ID,
  ClinicSettingsOrmEntity,
} from '../../modules/clinic-settings/clinic-settings.orm-entity';
import { GenderOrmEntity } from '../../modules/genders/gender.orm-entity';
import { PatientOrmEntity } from '../../modules/patients/patient.orm-entity';
import { UserOrmEntity } from '../../modules/users/user.orm-entity';
import { DEMO_CLINIC, DEMO_GENDERS } from './demo-clinic';
import { listDemoPatients } from './demo-patients';
import { DEMO_PASSWORD, DEMO_USERS } from './demo-users';

// Same cost as BcryptPasswordHasher.
const BCRYPT_COST = 10;

// Every step is an upsert, so running the seed again changes nothing and
// restores the demo password.

export async function writeUsers(manager: EntityManager): Promise<void> {
  const users = manager.getRepository(UserOrmEntity);
  const passwordHash = await hash(DEMO_PASSWORD, BCRYPT_COST);

  for (const demo of DEMO_USERS) {
    const existing = await users.findOneBy({ email: demo.email });
    const target = existing ?? users.create();
    await users.save(users.merge(target, { ...demo, passwordHash }));
    console.log(`Demo ${demo.role} ready: ${demo.email} / ${DEMO_PASSWORD}`);
  }
}

export async function writeClinic(manager: EntityManager): Promise<void> {
  await manager
    .getRepository(ClinicSettingsOrmEntity)
    .save({ id: CLINIC_SETTINGS_ID, ...DEMO_CLINIC });
  console.log(`Clinic ready: ${DEMO_CLINIC.title} (${DEMO_CLINIC.timeZone})`);
}

/** Returns each gender's id by its title. */
export async function writeGenders(
  manager: EntityManager,
): Promise<Map<string, string>> {
  const genders = manager.getRepository(GenderOrmEntity);
  const genderIds = new Map<string, string>();

  for (const title of DEMO_GENDERS) {
    const existing = await genders.findOneBy({ title });
    const gender = existing ?? (await genders.save(genders.create({ title })));
    genderIds.set(title, gender.id);
  }
  console.log(`Genders ready: ${DEMO_GENDERS.join(', ')}`);

  return genderIds;
}

interface WritePatientsInput {
  manager: EntityManager;
  genderIds: Map<string, string>;
}

export async function writePatients({
  manager,
  genderIds,
}: WritePatientsInput): Promise<void> {
  const patients = manager.getRepository(PatientOrmEntity);
  const demoPatients = listDemoPatients();

  for (const { gender, ...demo } of demoPatients) {
    const existing = await patients.findOneBy({
      firstName: demo.firstName,
      lastName: demo.lastName,
    });
    const target = existing ?? patients.create();
    const genderId = findGenderId({ genderIds, title: gender });
    await patients.save(patients.merge(target, { ...demo, genderId }));
  }
  console.log(`Demo patients ready: ${demoPatients.length}`);
}

interface FindGenderIdInput {
  genderIds: Map<string, string>;
  title: string | null;
}

function findGenderId({ genderIds, title }: FindGenderIdInput): string | null {
  if (title === null) return null;

  return genderIds.get(title) ?? null;
}
