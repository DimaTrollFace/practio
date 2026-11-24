import { WorkingSlot } from '../../domain/entities/working-slot';
import { EmployeeNotFoundError } from '../../domain/errors/employee-not-found.error';
import { EmployeeLookup } from '../ports/out/employee-lookup';
import { WorkingSlotRepository } from '../ports/out/working-slot.repository';

export class ListWorkingSlotsUseCase {
  constructor(
    private readonly employees: EmployeeLookup,
    private readonly slots: WorkingSlotRepository,
  ) {}

  async execute(employeeId: string): Promise<WorkingSlot[]> {
    const isEmployeeExisting = await this.employees.checkIsExisting(employeeId);
    if (!isEmployeeExisting) throw new EmployeeNotFoundError();

    return this.slots.listByEmployee(employeeId);
  }
}
