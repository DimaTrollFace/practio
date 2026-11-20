import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { WorkingSlotOverridesController } from './adapters/in/http/working-slot-overrides.controller';
import { WorkingSlotsController } from './adapters/in/http/working-slots.controller';
import { TypeOrmWorkingSlotOverrideRepository } from './adapters/out/persistence/typeorm-working-slot-override.repository';
import { TypeOrmWorkingSlotRepository } from './adapters/out/persistence/typeorm-working-slot.repository';
import { WorkingSlotOverrideOrmEntity } from './adapters/out/persistence/working-slot-override.orm-entity';
import { WorkingSlotOrmEntity } from './adapters/out/persistence/working-slot.orm-entity';
import { UsersModuleEmployeeLookup } from './adapters/out/users/users-module-employee-lookup';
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
import { DeleteWorkingSlotUseCase } from './application/use-cases/delete-working-slot.use-case';
import { ListWorkingSlotOverridesUseCase } from './application/use-cases/list-working-slot-overrides.use-case';
import { ListWorkingSlotsUseCase } from './application/use-cases/list-working-slots.use-case';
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
  controllers: [WorkingSlotsController, WorkingSlotOverridesController],
  providers: [
    { provide: EMPLOYEE_LOOKUP, useClass: UsersModuleEmployeeLookup },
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
      useFactory: (employees: EmployeeLookup, slots: WorkingSlotRepository) =>
        new CreateWorkingSlotUseCase(employees, slots),
      inject: [EMPLOYEE_LOOKUP, WORKING_SLOT_REPOSITORY],
    },
    {
      provide: UpdateWorkingSlotUseCase,
      useFactory: (slots: WorkingSlotRepository) =>
        new UpdateWorkingSlotUseCase(slots),
      inject: [WORKING_SLOT_REPOSITORY],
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
      ) => new CreateWorkingSlotOverrideUseCase(employees, overrides),
      inject: [EMPLOYEE_LOOKUP, WORKING_SLOT_OVERRIDE_REPOSITORY],
    },
    {
      provide: UpdateWorkingSlotOverrideUseCase,
      useFactory: (overrides: WorkingSlotOverrideRepository) =>
        new UpdateWorkingSlotOverrideUseCase(overrides),
      inject: [WORKING_SLOT_OVERRIDE_REPOSITORY],
    },
    {
      provide: DeleteWorkingSlotOverrideUseCase,
      useFactory: (overrides: WorkingSlotOverrideRepository) =>
        new DeleteWorkingSlotOverrideUseCase(overrides),
      inject: [WORKING_SLOT_OVERRIDE_REPOSITORY],
    },
  ],
})
export class SchedulesModule {}
