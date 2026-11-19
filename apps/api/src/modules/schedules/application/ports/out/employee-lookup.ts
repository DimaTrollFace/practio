export const EMPLOYEE_LOOKUP = Symbol('EMPLOYEE_LOOKUP');

export interface EmployeeLookup {
  exists(employeeId: string): Promise<boolean>;
}
