import { randomUUID } from 'node:crypto';
import { withTestDatabase } from './database.js';

// Rows the calendar shows: patients, an employee's working hours on a date,
// and appointments. Times are `HH:mm` on the clinic's wall clock and dates
// `YYYY-MM-DD`, as the API stores them.

export interface SeedPatientOptions {
  firstName?: string;
  /** Defaults to a unique name, so a search finds only this patient. */
  lastName?: string;
}

export interface SeededPatient {
  id: string;
  firstName: string;
  lastName: string;
}

export async function seedPatient(
  databaseName: string,
  {
    firstName = 'Olena',
    lastName = `Patient${randomUUID().slice(0, 8)}`,
  }: SeedPatientOptions = {},
): Promise<SeededPatient> {
  return withTestDatabase(databaseName, async (client) => {
    const inserted = await client.query<{ id: string }>(
      `insert into patients (first_name, last_name)
       values ($1, $2)
       returning id`,
      [firstName, lastName],
    );
    const row = inserted.rows[0];
    if (!row) throw new Error('Inserting a test patient returned no row');

    return { id: row.id, firstName, lastName };
  });
}

/** Removes a patient with their appointments, which would block the delete. */
export async function deleteSeededPatient(
  databaseName: string,
  { patientId }: { patientId: string },
): Promise<void> {
  if (!patientId) return;

  await withTestDatabase(databaseName, async (client) => {
    await client.query('begin');
    try {
      await client.query('delete from appointments where patient_id = $1', [
        patientId,
      ]);
      await client.query('delete from patients where id = $1', [patientId]);
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  });
}

export interface SeedWorkingHoursOptions {
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
}

/**
 * Working hours on one date, as a date-bound override. It goes with its
 * employee: deleting the user deletes it.
 */
export async function seedWorkingHours(
  databaseName: string,
  { employeeId, date, startTime, endTime }: SeedWorkingHoursOptions,
): Promise<void> {
  await withTestDatabase(databaseName, async (client) => {
    await client.query(
      `insert into employee_working_slot_overrides
         (employee_id, date, start_time, end_time)
       values ($1, $2, $3, $4)`,
      [employeeId, date, startTime, endTime],
    );
  });
}

export interface SeedAppointmentOptions {
  patientId: string;
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  /** An AppointmentStatus value from @practio/appointments; `scheduled` by default. */
  status?: string;
}

/**
 * Inserts an appointment as it is, without the API's checks. Delete it
 * through `deleteSeededPatient`.
 */
export async function seedAppointment(
  databaseName: string,
  {
    patientId,
    employeeId,
    date,
    startTime,
    endTime,
    status = 'scheduled',
  }: SeedAppointmentOptions,
): Promise<string> {
  return withTestDatabase(databaseName, async (client) => {
    const inserted = await client.query<{ id: string }>(
      `insert into appointments
         (patient_id, employee_id, date, start_time, end_time, status)
       values ($1, $2, $3, $4, $5, $6)
       returning id`,
      [patientId, employeeId, date, startTime, endTime, status],
    );
    const row = inserted.rows[0];
    if (!row) throw new Error('Inserting a test appointment returned no row');

    return row.id;
  });
}

export interface StoredAppointment {
  employeeId: string;
  date: string;
  /** `HH:mm`. */
  startTime: string;
  /** `HH:mm`. */
  endTime: string;
  status: string;
}

/** The appointment as the API stored it, or null when it is gone. */
export async function findAppointment(
  databaseName: string,
  { appointmentId }: { appointmentId: string },
): Promise<StoredAppointment | null> {
  return withTestDatabase(databaseName, async (client) => {
    const found = await client.query<{
      employee_id: string;
      date: string;
      start_time: string;
      end_time: string;
      status: string;
    }>(
      `select employee_id, to_char(date, 'YYYY-MM-DD') as date,
              to_char(start_time, 'HH24:MI') as start_time,
              to_char(end_time, 'HH24:MI') as end_time, status
       from appointments
       where id = $1`,
      [appointmentId],
    );
    const row = found.rows[0];
    if (!row) return null;

    return {
      employeeId: row.employee_id,
      date: row.date,
      startTime: row.start_time,
      endTime: row.end_time,
      status: row.status,
    };
  });
}

/** The ids of a patient's appointments, oldest first. */
export async function findPatientAppointmentIds(
  databaseName: string,
  { patientId }: { patientId: string },
): Promise<string[]> {
  return withTestDatabase(databaseName, async (client) => {
    const found = await client.query<{ id: string }>(
      `select id from appointments where patient_id = $1 order by created_at`,
      [patientId],
    );

    return found.rows.map((row) => row.id);
  });
}
