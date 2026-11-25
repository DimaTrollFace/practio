import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module';
import { PatientsModule } from '../patients/patients.module';
import { SchedulesModule } from '../schedules/schedules.module';
import { UsersModule } from '../users/users.module';
import { ReportsController } from './adapters/in/http/reports.controller';
import { AppointmentsModuleAppointmentStatisticsLookup } from './adapters/out/appointments/appointments-module-appointment-statistics-lookup';
import { PatientsModulePatientStatisticsLookup } from './adapters/out/patients/patients-module-patient-statistics-lookup';
import { SchedulesModuleWorkingTimeLookup } from './adapters/out/schedules/schedules-module-working-time-lookup';
import { UsersModuleEmployeeDirectory } from './adapters/out/users/users-module-employee-directory';
import {
  APPOINTMENT_STATISTICS_LOOKUP,
  AppointmentStatisticsLookup,
} from './application/ports/out/appointment-statistics-lookup';
import {
  EMPLOYEE_DIRECTORY,
  EmployeeDirectory,
} from './application/ports/out/employee-directory';
import {
  PATIENT_STATISTICS_LOOKUP,
  PatientStatisticsLookup,
} from './application/ports/out/patient-statistics-lookup';
import {
  WORKING_TIME_LOOKUP,
  WorkingTimeLookup,
} from './application/ports/out/working-time-lookup';
import { GetReportOverviewUseCase } from './application/use-cases/get-report-overview.use-case';

// Read only: owns no tables, asks the other contexts through their ports.
@Module({
  imports: [AppointmentsModule, PatientsModule, SchedulesModule, UsersModule],
  controllers: [ReportsController],
  providers: [
    {
      provide: APPOINTMENT_STATISTICS_LOOKUP,
      useClass: AppointmentsModuleAppointmentStatisticsLookup,
    },
    {
      provide: PATIENT_STATISTICS_LOOKUP,
      useClass: PatientsModulePatientStatisticsLookup,
    },
    {
      provide: WORKING_TIME_LOOKUP,
      useClass: SchedulesModuleWorkingTimeLookup,
    },
    { provide: EMPLOYEE_DIRECTORY, useClass: UsersModuleEmployeeDirectory },
    {
      provide: GetReportOverviewUseCase,
      useFactory: (
        appointments: AppointmentStatisticsLookup,
        patients: PatientStatisticsLookup,
        workingTime: WorkingTimeLookup,
        employees: EmployeeDirectory,
      ) =>
        new GetReportOverviewUseCase({
          appointments,
          patients,
          workingTime,
          employees,
        }),
      inject: [
        APPOINTMENT_STATISTICS_LOOKUP,
        PATIENT_STATISTICS_LOOKUP,
        WORKING_TIME_LOOKUP,
        EMPLOYEE_DIRECTORY,
      ],
    },
  ],
})
export class ReportingModule {}
