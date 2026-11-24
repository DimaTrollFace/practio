import type { Role } from '@practio/permissions';

export const EMPLOYEE_LOOKUP = Symbol('EMPLOYEE_LOOKUP');

// Who an employee is, as far as schedules show it.
export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  role: Role;
}

export interface EmployeeLookup {
  checkIsExisting(employeeId: string): Promise<boolean>;
  /** Every employee, by last name, first name, then id. */
  listAll(): Promise<Employee[]>;
}
