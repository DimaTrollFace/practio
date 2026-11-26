import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  TRANSACTION_RUNNER,
  TransactionRunner,
} from '../../shared/transaction-runner';
import { ClinicSettingsModule } from '../clinic-settings/clinic-settings.module';
import { PatientsModule } from '../patients/patients.module';
import { SchedulesModule } from '../schedules/schedules.module';
import { UsersModule } from '../users/users.module';
import { AppointmentsController } from './adapters/in/http/appointments.controller';
import { ClinicSettingsClinicClock } from './adapters/out/clinic-settings/clinic-settings-clinic-clock';
import { AppointmentOrmEntity } from './adapters/out/persistence/appointment.orm-entity';
import { PostgresAppointmentBookingLock } from './adapters/out/persistence/postgres-appointment-booking-lock';
import { TypeOrmAppointmentStatisticsRepository } from './adapters/out/persistence/typeorm-appointment-statistics.repository';
import { TypeOrmAppointmentRepository } from './adapters/out/persistence/typeorm-appointment.repository';
import { PatientsModulePatientLookup } from './adapters/out/patients/patients-module-patient-lookup';
import { SchedulesModuleWorkingHoursLookup } from './adapters/out/schedules/schedules-module-working-hours-lookup';
import { UsersModuleEmployeeLookup } from './adapters/out/users/users-module-employee-lookup';
import { APPOINTMENT_STATISTICS } from './application/ports/in/appointment-statistics';
import {
  APPOINTMENT_STATISTICS_REPOSITORY,
  AppointmentStatisticsRepository,
} from './application/ports/out/appointment-statistics.repository';
import {
  APPOINTMENT_BOOKING_LOCK,
  AppointmentBookingLock,
} from './application/ports/out/appointment-booking-lock';
import {
  APPOINTMENT_REPOSITORY,
  AppointmentRepository,
} from './application/ports/out/appointment.repository';
import {
  CLINIC_CLOCK,
  ClinicClock,
} from './application/ports/out/clinic-clock';
import {
  EMPLOYEE_LOOKUP,
  EmployeeLookup,
} from './application/ports/out/employee-lookup';
import {
  PATIENT_LOOKUP,
  PatientLookup,
} from './application/ports/out/patient-lookup';
import {
  WORKING_HOURS_LOOKUP,
  WorkingHoursLookup,
} from './application/ports/out/working-hours-lookup';
import { CreateAppointmentUseCase } from './application/use-cases/create-appointment.use-case';
import { GetAppointmentStatisticsUseCase } from './application/use-cases/get-appointment-statistics.use-case';
import { DeleteAppointmentUseCase } from './application/use-cases/delete-appointment.use-case';
import { GetAppointmentUseCase } from './application/use-cases/get-appointment.use-case';
import { ListAppointmentsUseCase } from './application/use-cases/list-appointments.use-case';
import { UpdateAppointmentUseCase } from './application/use-cases/update-appointment.use-case';

@Module({
  imports: [
    ClinicSettingsModule,
    PatientsModule,
    SchedulesModule,
    UsersModule,
    TypeOrmModule.forFeature([AppointmentOrmEntity]),
  ],
  controllers: [AppointmentsController],
  providers: [
    { provide: APPOINTMENT_REPOSITORY, useClass: TypeOrmAppointmentRepository },
    { provide: PATIENT_LOOKUP, useClass: PatientsModulePatientLookup },
    { provide: EMPLOYEE_LOOKUP, useClass: UsersModuleEmployeeLookup },
    {
      provide: WORKING_HOURS_LOOKUP,
      useClass: SchedulesModuleWorkingHoursLookup,
    },
    {
      provide: APPOINTMENT_BOOKING_LOCK,
      useClass: PostgresAppointmentBookingLock,
    },
    { provide: CLINIC_CLOCK, useClass: ClinicSettingsClinicClock },
    {
      provide: ListAppointmentsUseCase,
      useFactory: (
        appointments: AppointmentRepository,
        patients: PatientLookup,
      ) => new ListAppointmentsUseCase(appointments, patients),
      inject: [APPOINTMENT_REPOSITORY, PATIENT_LOOKUP],
    },
    {
      provide: GetAppointmentUseCase,
      useFactory: (
        appointments: AppointmentRepository,
        patients: PatientLookup,
      ) => new GetAppointmentUseCase(appointments, patients),
      inject: [APPOINTMENT_REPOSITORY, PATIENT_LOOKUP],
    },
    {
      provide: CreateAppointmentUseCase,
      useFactory: (
        appointments: AppointmentRepository,
        patients: PatientLookup,
        employees: EmployeeLookup,
        workingHours: WorkingHoursLookup,
        transactions: TransactionRunner,
        bookingLock: AppointmentBookingLock,
        clock: ClinicClock,
      ) =>
        new CreateAppointmentUseCase({
          appointments,
          patients,
          employees,
          workingHours,
          transactions,
          bookingLock,
          clock,
        }),
      inject: [
        APPOINTMENT_REPOSITORY,
        PATIENT_LOOKUP,
        EMPLOYEE_LOOKUP,
        WORKING_HOURS_LOOKUP,
        TRANSACTION_RUNNER,
        APPOINTMENT_BOOKING_LOCK,
        CLINIC_CLOCK,
      ],
    },
    {
      provide: UpdateAppointmentUseCase,
      useFactory: (
        appointments: AppointmentRepository,
        patients: PatientLookup,
        employees: EmployeeLookup,
        workingHours: WorkingHoursLookup,
        transactions: TransactionRunner,
        bookingLock: AppointmentBookingLock,
        clock: ClinicClock,
      ) =>
        new UpdateAppointmentUseCase({
          appointments,
          patients,
          employees,
          workingHours,
          transactions,
          bookingLock,
          clock,
        }),
      inject: [
        APPOINTMENT_REPOSITORY,
        PATIENT_LOOKUP,
        EMPLOYEE_LOOKUP,
        WORKING_HOURS_LOOKUP,
        TRANSACTION_RUNNER,
        APPOINTMENT_BOOKING_LOCK,
        CLINIC_CLOCK,
      ],
    },
    {
      provide: DeleteAppointmentUseCase,
      useFactory: (
        appointments: AppointmentRepository,
        transactions: TransactionRunner,
      ) => new DeleteAppointmentUseCase({ appointments, transactions }),
      inject: [APPOINTMENT_REPOSITORY, TRANSACTION_RUNNER],
    },
    {
      provide: APPOINTMENT_STATISTICS_REPOSITORY,
      useClass: TypeOrmAppointmentStatisticsRepository,
    },
    {
      provide: APPOINTMENT_STATISTICS,
      useFactory: (statistics: AppointmentStatisticsRepository) =>
        new GetAppointmentStatisticsUseCase(statistics),
      inject: [APPOINTMENT_STATISTICS_REPOSITORY],
    },
  ],
  exports: [APPOINTMENT_STATISTICS],
})
export class AppointmentsModule {}
