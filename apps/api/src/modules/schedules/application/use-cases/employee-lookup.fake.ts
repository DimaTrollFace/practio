import { EmployeeLookup } from '../ports/out/employee-lookup';

export class FakeEmployeeLookup implements EmployeeLookup {
  constructor(private readonly ids: readonly string[]) {}

  async exists(employeeId: string): Promise<boolean> {
    return this.ids.includes(employeeId);
  }
}
