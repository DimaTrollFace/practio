export const EMPLOYEE_LOOKUP = Symbol('EMPLOYEE_LOOKUP');

export interface EmployeeLookup {
  checkIsExisting(employeeId: string): Promise<boolean>;
}
