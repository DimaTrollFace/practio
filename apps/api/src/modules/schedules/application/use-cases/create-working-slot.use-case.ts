import {
  assertValidSlotTimes,
  slotsOverlap,
  WorkingSlot,
  WorkingSlotTimes,
} from '../../domain/entities/working-slot';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { OverlappingWorkingSlotError } from '../../domain/errors/overlapping-working-slot.error';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { WorkingSlotRepository } from '../ports/out/working-slot.repository';

export interface CreateWorkingSlotCommand extends WorkingSlotTimes {
  employeeId: string;
}

export class CreateWorkingSlotUseCase {
  constructor(
    private readonly employees: EmployeeLookup,
    private readonly slots: WorkingSlotRepository,
  ) {}

  async execute(command: CreateWorkingSlotCommand): Promise<WorkingSlot> {
    assertValidSlotTimes(command);

    const employeeExists = await this.employees.exists(command.employeeId);
    if (!employeeExists) throw new EmployeeNotFoundError();

    const existingSlots = await this.slots.listByEmployee(command.employeeId);
    const overlapsExisting = existingSlots.some((slot) =>
      slotsOverlap(slot, command),
    );
    if (overlapsExisting) throw new OverlappingWorkingSlotError();

    return this.slots.create({
      employeeId: command.employeeId,
      dayOfWeek: command.dayOfWeek,
      start: command.start,
      end: command.end,
    });
  }
}
