import { hash } from 'bcrypt';
import { type EntityManager, In } from 'typeorm';
import {
  CLINIC_SETTINGS_ID,
  ClinicSettingsOrmEntity,
} from '../../modules/clinic-settings/clinic-settings.orm-entity';
import { GenderOrmEntity } from '../../modules/genders/gender.orm-entity';
import { PatientOrmEntity } from '../../modules/patients/patient.orm-entity';
import { WorkingSlotOverrideOrmEntity } from '../../modules/schedules/adapters/out/persistence/working-slot-override.orm-entity';
import { WorkingSlotOrmEntity } from '../../modules/schedules/adapters/out/persistence/working-slot.orm-entity';
import { UserOrmEntity } from '../../modules/users/user.orm-entity';
import { DEMO_CLINIC, DEMO_GENDERS } from './demo-clinic';
import { type ClinicNow, shiftDate, toClinicInstant } from './clinic-now';
import { listDemoPatients, listDemoSignUps } from './demo-patients';
import { DEMO_WEEKLY_SLOTS, listDemoOverrides } from './demo-schedules';
import { DEMO_EMPLOYEE_EMAILS, DEMO_PASSWORD, DEMO_USERS } from './demo-users';

// Same cost as BcryptPasswordHasher.
const BCRYPT_COST = 10;

// Users, clinic, genders and patients are upserts: running the seed again
// adds nobody and restores the demo password. Dates follow today, so a rerun
// moves them, and schedules are replaced.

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
    if (existing) {
      genderIds.set(title, existing.id);
      continue;
    }

    const created = await genders.save(genders.create({ title }));
    genderIds.set(title, created.id);
  }
  console.log(`Genders ready: ${DEMO_GENDERS.join(', ')}`);

  return genderIds;
}

interface WritePatientsInput {
  manager: EntityManager;
  genderIds: Map<string, string>;
  now: ClinicNow;
}

export async function writePatients({
  manager,
  genderIds,
  now,
}: WritePatientsInput): Promise<void> {
  const patients = manager.getRepository(PatientOrmEntity);
  const demoPatients = listDemoPatients();
  const signUps = listDemoSignUps(demoPatients.length);

  for (const [index, { gender, ...demo }] of demoPatients.entries()) {
    const existing = await patients.findOneBy({
      firstName: demo.firstName,
      lastName: demo.lastName,
    });
    const target = existing ?? patients.create();
    const genderId = findGenderId({ genderIds, title: gender });
    const saved = await patients.save(
      patients.merge(target, { ...demo, genderId }),
    );

    // Set apart from the save, which fills created_at itself on insert.
    const signUp = signUps[index];
    const signUpDate = shiftDate({ date: now.date, days: -signUp.daysAgo });
    const createdAt = toClinicInstant({
      date: signUpDate,
      time: signUp.time,
      timeZone: DEMO_CLINIC.timeZone,
    });
    await patients.update(saved.id, { createdAt });
  }
  console.log(`Demo patients ready: ${demoPatients.length}`);
}

interface WriteSchedulesInput {
  manager: EntityManager;
  now: ClinicNow;
}

// Replaces the weekly slots and overrides of the demo employees. Other
// employees' hours stay as they are.
export async function writeSchedules({
  manager,
  now,
}: WriteSchedulesInput): Promise<void> {
  const slots = manager.getRepository(WorkingSlotOrmEntity);
  const overrides = manager.getRepository(WorkingSlotOverrideOrmEntity);
  const employeeIds = await findEmployeeIdsByEmail(manager);
  const demoEmployeeIds = [...employeeIds.values()];

  await slots.delete({ employeeId: In(demoEmployeeIds) });
  await overrides.delete({ employeeId: In(demoEmployeeIds) });

  const slotRows = Object.entries(DEMO_WEEKLY_SLOTS).flatMap(
    ([email, weekly]) => {
      const employeeId = requireId({ ids: employeeIds, email });

      return weekly.map((slot) => ({
        employeeId,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.start,
        endTime: slot.end,
      }));
    },
  );
  const overrideRows = Object.entries(listDemoOverrides(now.date)).flatMap(
    ([email, changed]) => {
      const employeeId = requireId({ ids: employeeIds, email });

      return changed.map((override) => ({
        employeeId,
        date: override.date,
        startTime: override.start,
        endTime: override.end,
      }));
    },
  );
  await slots.insert(slotRows);
  await overrides.insert(overrideRows);
  console.log(
    `Schedules ready: ${slotRows.length} weekly slots, ${overrideRows.length} overrides`,
  );
}

/** Each demo employee's id by email. */
async function findEmployeeIdsByEmail(
  manager: EntityManager,
): Promise<Map<string, string>> {
  const emails = Object.values(DEMO_EMPLOYEE_EMAILS);
  const users = await manager
    .getRepository(UserOrmEntity)
    .findBy({ email: In(emails) });
  const entries = users.map((user): [string, string] => [user.email, user.id]);

  return new Map(entries);
}

interface RequireIdInput {
  ids: Map<string, string>;
  email: string;
}

function requireId({ ids, email }: RequireIdInput): string {
  const id = ids.get(email);
  if (!id) throw new Error(`Demo user ${email} is missing; seed users first`);

  return id;
}

interface FindGenderIdInput {
  genderIds: Map<string, string>;
  title: string | null;
}

function findGenderId({ genderIds, title }: FindGenderIdInput): string | null {
  if (title === null) return null;

  return genderIds.get(title) ?? null;
}
