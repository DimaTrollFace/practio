import { formatTime } from '@practio/dates';
import { hash } from 'bcrypt';
import type { Role } from '@practio/permissions';
import { type EntityManager, In } from 'typeorm';
import { AppointmentOrmEntity } from '../../modules/appointments/adapters/out/persistence/appointment.orm-entity';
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
import {
  type DemoStaffMember,
  generateDemoAppointments,
} from './demo-appointments';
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

interface WriteAppointmentsInput {
  manager: EntityManager;
  now: ClinicNow;
}

// Replaces the appointments of the demo employees with ones around today.
// Other employees' appointments stay as they are.
export async function writeAppointments({
  manager,
  now,
}: WriteAppointmentsInput): Promise<void> {
  const appointments = manager.getRepository(AppointmentOrmEntity);
  const employeeIds = await findEmployeeIdsByEmail(manager);
  const demoEmployeeIds = [...employeeIds.values()];
  const staff = listDemoStaff({ employeeIds, today: now.date });
  const patientIds = await findDemoPatientIds(manager);

  await appointments.delete({ employeeId: In(demoEmployeeIds) });

  const generated = generateDemoAppointments({ staff, patientIds, now });
  const rows = generated.map((appointment) => {
    const startTime = formatTime(appointment.start);
    const endTime = formatTime(appointment.end);

    return {
      patientId: appointment.patientId,
      employeeId: appointment.employeeId,
      date: appointment.date,
      startTime,
      endTime,
      status: appointment.status,
      reason: appointment.reason,
      notes: appointment.notes,
      cancellationReason: appointment.cancellationReason,
    };
  });
  for (let index = 0; index < rows.length; index += INSERT_CHUNK_SIZE) {
    const chunk = rows.slice(index, index + INSERT_CHUNK_SIZE);
    await appointments.insert(chunk);
  }
  console.log(`Appointments ready: ${rows.length}`);
}

// Rows per INSERT, well under Postgres' limit of 65535 parameters.
const INSERT_CHUNK_SIZE = 500;

interface ListDemoStaffInput {
  employeeIds: Map<string, string>;
  today: string;
}

/** The demo employees who take appointments, with their hours. */
function listDemoStaff({
  employeeIds,
  today,
}: ListDemoStaffInput): DemoStaffMember[] {
  const overrides = listDemoOverrides(today);

  return Object.values(DEMO_EMPLOYEE_EMAILS).map((email) => {
    const employeeId = requireId({ ids: employeeIds, email });
    const role = requireRole(email);
    const weeklySlots = DEMO_WEEKLY_SLOTS[email] ?? [];
    const employeeOverrides = overrides[email] ?? [];

    return { employeeId, role, weeklySlots, overrides: employeeOverrides };
  });
}

function requireRole(email: string): Role {
  const user = DEMO_USERS.find((candidate) => candidate.email === email);
  if (!user) throw new Error(`Demo user ${email} is not in DEMO_USERS`);

  return user.role;
}

// The demo patients' ids in the order of listDemoPatients, so the same
// patients get the same bookings in every database.
async function findDemoPatientIds(manager: EntityManager): Promise<string[]> {
  const rows = await manager
    .getRepository(PatientOrmEntity)
    .find({ select: { id: true, firstName: true, lastName: true } });
  const idsByName = new Map(
    rows.map((row) => [`${row.firstName} ${row.lastName}`, row.id]),
  );

  return listDemoPatients().map((patient) => {
    const name = `${patient.firstName} ${patient.lastName}`;
    const id = idsByName.get(name);
    if (!id)
      throw new Error(`Demo patient ${name} is missing; seed patients first`);

    return id;
  });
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
