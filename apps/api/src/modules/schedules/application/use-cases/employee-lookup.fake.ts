import { Role } from '@practio/permissions';
import { Employee, EmployeeLookup } from '../ports/out/employee-lookup';

// Takes ids, or whole employees when a test reads their names.
export class FakeEmployeeLookup implements EmployeeLookup {
  private readonly employees: Employee[];

  constructor(entries: readonly (string | Employee)[]) {
    this.employees = entries.map((entry) =>
      typeof entry === 'string' ? buildEmployee({ id: entry }) : entry,
    );
  }

  async checkIsExisting(employeeId: string): Promise<boolean> {
    return this.employees.some((employee) => employee.id === employeeId);
  }

  // In the given order: the test states the order the real lookup sorts into.
  async listAll(): Promise<Employee[]> {
    return this.employees.map((employee) => ({ ...employee }));
  }
}

export function buildEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 'employee-1',
    firstName: 'Ann',
    lastName: 'Lee',
    role: Role.Doctor,
    ...overrides,
  };
}
