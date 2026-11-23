import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PatientsModule } from '../patients/patients.module';
import { UsersModule } from '../users/users.module';
import { AppointmentsController } from './adapters/in/http/appointments.controller';
import { AppointmentOrmEntity } from './adapters/out/persistence/appointment.orm-entity';
import { TypeOrmAppointmentRepository } from './adapters/out/persistence/typeorm-appointment.repository';
import { PatientsModulePatientLookup } from './adapters/out/patients/patients-module-patient-lookup';
import { UsersModuleEmployeeLookup } from './adapters/out/users/users-module-employee-lookup';
import {
  APPOINTMENT_REPOSITORY,
  AppointmentRepository,
} from './application/ports/out/appointment.repository';
import {
  EMPLOYEE_LOOKUP,
  EmployeeLookup,
} from './application/ports/out/employee-lookup';
import {
  PATIENT_LOOKUP,
  PatientLookup,
} from './application/ports/out/patient-lookup';
import { CreateAppointmentUseCase } from './application/use-cases/create-appointment.use-case';
import { DeleteAppointmentUseCase } from './application/use-cases/delete-appointment.use-case';
import { GetAppointmentUseCase } from './application/use-cases/get-appointment.use-case';
import { ListAppointmentsUseCase } from './application/use-cases/list-appointments.use-case';
import { UpdateAppointmentUseCase } from './application/use-cases/update-appointment.use-case';

@Module({
  imports: [
    PatientsModule,
    UsersModule,
    TypeOrmModule.forFeature([AppointmentOrmEntity]),
  ],
  controllers: [AppointmentsController],
  providers: [
    { provide: APPOINTMENT_REPOSITORY, useClass: TypeOrmAppointmentRepository },
    { provide: PATIENT_LOOKUP, useClass: PatientsModulePatientLookup },
    { provide: EMPLOYEE_LOOKUP, useClass: UsersModuleEmployeeLookup },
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
      ) => new CreateAppointmentUseCase(appointments, patients, employees),
      inject: [APPOINTMENT_REPOSITORY, PATIENT_LOOKUP, EMPLOYEE_LOOKUP],
    },
    {
      provide: UpdateAppointmentUseCase,
      useFactory: (
        appointments: AppointmentRepository,
        patients: PatientLookup,
        employees: EmployeeLookup,
      ) => new UpdateAppointmentUseCase(appointments, patients, employees),
      inject: [APPOINTMENT_REPOSITORY, PATIENT_LOOKUP, EMPLOYEE_LOOKUP],
    },
    {
      provide: DeleteAppointmentUseCase,
      useFactory: (appointments: AppointmentRepository) =>
        new DeleteAppointmentUseCase(appointments),
      inject: [APPOINTMENT_REPOSITORY],
    },
  ],
})
export class AppointmentsModule {}
