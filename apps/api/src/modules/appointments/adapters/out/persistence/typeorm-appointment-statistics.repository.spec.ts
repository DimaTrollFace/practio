import 'reflect-metadata';
import { AppointmentStatus } from '@practio/appointments';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { GenderOrmEntity } from '../../../../genders/gender.orm-entity';
import { PatientOrmEntity } from '../../../../patients/patient.orm-entity';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import { AppointmentOrmEntity } from './appointment.orm-entity';
import { TypeOrmAppointmentStatisticsRepository } from './typeorm-appointment-statistics.repository';

const ANN = '11111111-1111-4111-8111-111111111111';
const BOB = '33333333-3333-4333-8333-333333333333';
const PATIENT_ID = '22222222-2222-4222-8222-222222222222';
const DATABASE = 'practio_test_appointment_statistics';

// 2026-11-23 is a Monday.
const MONDAY = '2026-11-23';
const TUESDAY = '2026-11-24';
const WEEK = { from: MONDAY, to: '2026-11-29' };

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

interface Row {
  employeeId?: string;
  date?: string;
  startTime: string;
  endTime: string;
  status?: AppointmentStatus;
}

describe('TypeOrmAppointmentStatisticsRepository', () => {
  let dataSource: DataSource;
  let rows: Repository<AppointmentOrmEntity>;
  let repository: TypeOrmAppointmentStatisticsRepository;

  function seed(appointments: Row[]) {
    return rows.save(
      appointments.map((appointment) => ({
        patientId: PATIENT_ID,
        employeeId: ANN,
        date: MONDAY,
        status: AppointmentStatus.Scheduled,
        ...appointment,
      })),
    );
  }

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [
        AppointmentOrmEntity,
        PatientOrmEntity,
        GenderOrmEntity,
        UserOrmEntity,
      ],
      // A database of its own, rebuilt each run.
      dropSchema: true,
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    // Appointments point at a user and a patient (foreign keys).
    await dataSource.getRepository(UserOrmEntity).save(
      [ANN, BOB].map((id) => ({
        id,
        email: `${id}@example.com`,
        passwordHash: 'hash',
      })),
    );
    await dataSource
      .getRepository(PatientOrmEntity)
      .save({ id: PATIENT_ID, firstName: 'Ada', lastName: 'Lovelace' });
    rows = dataSource.getRepository(AppointmentOrmEntity);
    repository = new TypeOrmAppointmentStatisticsRepository(
      await createTransactionHost(dataSource),
    );
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await rows.clear();
  });

  it('counts appointments per date and status, cancelled ones included', async () => {
    await seed([
      { startTime: '09:00', endTime: '09:30' },
      { startTime: '10:00', endTime: '10:30' },
      {
        startTime: '11:00',
        endTime: '11:30',
        status: AppointmentStatus.Cancelled,
      },
      { date: TUESDAY, startTime: '09:00', endTime: '09:30' },
      // Outside the period.
      { date: '2026-11-30', startTime: '09:00', endTime: '09:30' },
    ]);

    await expect(repository.countByDayAndStatus(WEEK)).resolves.toEqual([
      { date: MONDAY, status: AppointmentStatus.Scheduled, count: 2 },
      { date: MONDAY, status: AppointmentStatus.Cancelled, count: 1 },
      { date: TUESDAY, status: AppointmentStatus.Scheduled, count: 1 },
    ]);
  });

  it('sums booked minutes per employee, skipping cancelled and no-show', async () => {
    await seed([
      { startTime: '09:00', endTime: '09:30' },
      {
        startTime: '10:00',
        endTime: '11:15',
        status: AppointmentStatus.Completed,
      },
      {
        startTime: '12:00',
        endTime: '13:00',
        status: AppointmentStatus.NoShow,
      },
      { employeeId: BOB, startTime: '09:00', endTime: '09:45' },
      {
        employeeId: BOB,
        startTime: '10:00',
        endTime: '11:00',
        status: AppointmentStatus.Cancelled,
      },
    ]);

    const totals = await repository.sumBookedMinutesByEmployee(WEEK);

    expect(totals).toEqual([
      { employeeId: ANN, minutes: 105 },
      { employeeId: BOB, minutes: 45 },
    ]);
  });

  it('counts booked appointments by ISO weekday and starting hour', async () => {
    await seed([
      { startTime: '09:00', endTime: '09:30' },
      { startTime: '09:30', endTime: '10:00' },
      { date: TUESDAY, startTime: '14:15', endTime: '14:45' },
      {
        date: TUESDAY,
        startTime: '15:00',
        endTime: '15:30',
        status: AppointmentStatus.Cancelled,
      },
      // 2026-11-29 is a Sunday.
      { date: '2026-11-29', startTime: '08:00', endTime: '08:30' },
    ]);

    await expect(repository.countByWeekdayAndHour(WEEK)).resolves.toEqual([
      { dayOfWeek: 1, hour: 9, count: 2 },
      { dayOfWeek: 2, hour: 14, count: 1 },
      { dayOfWeek: 7, hour: 8, count: 1 },
    ]);
  });
});
