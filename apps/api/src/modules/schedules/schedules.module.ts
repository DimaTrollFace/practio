import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  TRANSACTION_RUNNER,
  TransactionRunner,
} from '../../shared/transaction-runner';
import { UsersModule } from '../users/users.module';
import { EmployeeSchedulesController } from './adapters/in/http/employee-schedules.controller';
import { WorkingSlotOverridesController } from './adapters/in/http/working-slot-overrides.controller';
import { WorkingSlotsController } from './adapters/in/http/working-slots.controller';
import { PostgresEmployeeScheduleLock } from './adapters/out/persistence/postgres-employee-schedule-lock';
import { TypeOrmWorkingSlotOverrideRepository } from './adapters/out/persistence/typeorm-working-slot-override.repository';
import { TypeOrmWorkingSlotRepository } from './adapters/out/persistence/typeorm-working-slot.repository';
import { WorkingSlotOverrideOrmEntity } from './adapters/out/persistence/working-slot-override.orm-entity';
import { WorkingSlotOrmEntity } from './adapters/out/persistence/working-slot.orm-entity';
import { UsersModuleEmployeeLookup } from './adapters/out/users/users-module-employee-lookup';
import { EMPLOYEE_WORKING_HOURS } from './application/ports/in/employee-working-hours';
import { WORKING_TIME_SUMMARY } from './application/ports/in/working-time-summary';
import {
  EMPLOYEE_SCHEDULE_LOCK,
  EmployeeScheduleLock,
} from './application/ports/out/employee-schedule-lock';
import {
  EMPLOYEE_LOOKUP,
  EmployeeLookup,
} from './application/ports/out/employee-lookup';
import {
  WORKING_SLOT_OVERRIDE_REPOSITORY,
  WorkingSlotOverrideRepository,
} from './application/ports/out/working-slot-override.repository';
import {
  WORKING_SLOT_REPOSITORY,
  WorkingSlotRepository,
} from './application/ports/out/working-slot.repository';
import { CreateWorkingSlotOverrideUseCase } from './application/use-cases/create-working-slot-override.use-case';
import { CreateWorkingSlotUseCase } from './application/use-cases/create-working-slot.use-case';
import { DeleteWorkingSlotOverrideUseCase } from './application/use-cases/delete-working-slot-override.use-case';
import { GetEmployeeWorkingDayUseCase } from './application/use-cases/get-employee-working-day.use-case';
import { DeleteWorkingSlotUseCase } from './application/use-cases/delete-working-slot.use-case';
import { ListEmployeeSchedulesUseCase } from './application/use-cases/list-employee-schedules.use-case';
import { ListWorkingSlotOverridesUseCase } from './application/use-cases/list-working-slot-overrides.use-case';
import { ListWorkingSlotsUseCase } from './application/use-cases/list-working-slots.use-case';
import { SumWorkingMinutesUseCase } from './application/use-cases/sum-working-minutes.use-case';
import { UpdateWorkingSlotOverrideUseCase } from './application/use-cases/update-working-slot-override.use-case';
import { UpdateWorkingSlotUseCase } from './application/use-cases/update-working-slot.use-case';

@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([
      WorkingSlotOrmEntity,
      WorkingSlotOverrideOrmEntity,
    ]),
  ],
  controllers: [
    WorkingSlotsController,
    WorkingSlotOverridesController,
    EmployeeSchedulesController,
  ],
  providers: [
    { provide: EMPLOYEE_LOOKUP, useClass: UsersModuleEmployeeLookup },
    {
      provide: EMPLOYEE_SCHEDULE_LOCK,
      useClass: PostgresEmployeeScheduleLock,
    },
    {
      provide: WORKING_SLOT_REPOSITORY,
      useClass: TypeOrmWorkingSlotRepository,
    },
    {
      provide: ListWorkingSlotsUseCase,
      useFactory: (employees: EmployeeLookup, slots: WorkingSlotRepository) =>
        new ListWorkingSlotsUseCase(employees, slots),
      inject: [EMPLOYEE_LOOKUP, WORKING_SLOT_REPOSITORY],
    },
    {
      provide: CreateWorkingSlotUseCase,
      useFactory: (
        employees: EmployeeLookup,
        slots: WorkingSlotRepository,
        transactions: TransactionRunner,
        scheduleLock: EmployeeScheduleLock,
      ) =>
        new CreateWorkingSlotUseCase(
          employees,
          slots,
          transactions,
          scheduleLock,
        ),
      inject: [
        EMPLOYEE_LOOKUP,
        WORKING_SLOT_REPOSITORY,
        TRANSACTION_RUNNER,
        EMPLOYEE_SCHEDULE_LOCK,
      ],
    },
    {
      provide: UpdateWorkingSlotUseCase,
      useFactory: (
        slots: WorkingSlotRepository,
        transactions: TransactionRunner,
        scheduleLock: EmployeeScheduleLock,
      ) => new UpdateWorkingSlotUseCase(slots, transactions, scheduleLock),
      inject: [
        WORKING_SLOT_REPOSITORY,
        TRANSACTION_RUNNER,
        EMPLOYEE_SCHEDULE_LOCK,
      ],
    },
    {
      provide: DeleteWorkingSlotUseCase,
      useFactory: (slots: WorkingSlotRepository) =>
        new DeleteWorkingSlotUseCase(slots),
      inject: [WORKING_SLOT_REPOSITORY],
    },
    {
      provide: WORKING_SLOT_OVERRIDE_REPOSITORY,
      useClass: TypeOrmWorkingSlotOverrideRepository,
    },
    {
      provide: ListWorkingSlotOverridesUseCase,
      useFactory: (
        employees: EmployeeLookup,
        overrides: WorkingSlotOverrideRepository,
      ) => new ListWorkingSlotOverridesUseCase(employees, overrides),
      inject: [EMPLOYEE_LOOKUP, WORKING_SLOT_OVERRIDE_REPOSITORY],
    },
    {
      provide: CreateWorkingSlotOverrideUseCase,
      useFactory: (
        employees: EmployeeLookup,
        overrides: WorkingSlotOverrideRepository,
        transactions: TransactionRunner,
        scheduleLock: EmployeeScheduleLock,
      ) =>
        new CreateWorkingSlotOverrideUseCase(
          employees,
          overrides,
          transactions,
          scheduleLock,
        ),
      inject: [
        EMPLOYEE_LOOKUP,
        WORKING_SLOT_OVERRIDE_REPOSITORY,
        TRANSACTION_RUNNER,
        EMPLOYEE_SCHEDULE_LOCK,
      ],
    },
    {
      provide: UpdateWorkingSlotOverrideUseCase,
      useFactory: (
        overrides: WorkingSlotOverrideRepository,
        transactions: TransactionRunner,
        scheduleLock: EmployeeScheduleLock,
      ) =>
        new UpdateWorkingSlotOverrideUseCase(
          overrides,
          transactions,
          scheduleLock,
        ),
      inject: [
        WORKING_SLOT_OVERRIDE_REPOSITORY,
        TRANSACTION_RUNNER,
        EMPLOYEE_SCHEDULE_LOCK,
      ],
    },
    {
      provide: DeleteWorkingSlotOverrideUseCase,
      useFactory: (overrides: WorkingSlotOverrideRepository) =>
        new DeleteWorkingSlotOverrideUseCase(overrides),
      inject: [WORKING_SLOT_OVERRIDE_REPOSITORY],
    },
    {
      provide: ListEmployeeSchedulesUseCase,
      useFactory: (
        employees: EmployeeLookup,
        slots: WorkingSlotRepository,
        overrides: WorkingSlotOverrideRepository,
      ) => new ListEmployeeSchedulesUseCase(employees, slots, overrides),
      inject: [
        EMPLOYEE_LOOKUP,
        WORKING_SLOT_REPOSITORY,
        WORKING_SLOT_OVERRIDE_REPOSITORY,
      ],
    },
    {
      provide: EMPLOYEE_WORKING_HOURS,
      useFactory: (
        slots: WorkingSlotRepository,
        overrides: WorkingSlotOverrideRepository,
      ) => new GetEmployeeWorkingDayUseCase(slots, overrides),
      inject: [WORKING_SLOT_REPOSITORY, WORKING_SLOT_OVERRIDE_REPOSITORY],
    },
    {
      provide: WORKING_TIME_SUMMARY,
      useFactory: (
        slots: WorkingSlotRepository,
        overrides: WorkingSlotOverrideRepository,
      ) => new SumWorkingMinutesUseCase(slots, overrides),
      inject: [WORKING_SLOT_REPOSITORY, WORKING_SLOT_OVERRIDE_REPOSITORY],
    },
  ],
  exports: [EMPLOYEE_WORKING_HOURS, WORKING_TIME_SUMMARY],
})
export class SchedulesModule {}
