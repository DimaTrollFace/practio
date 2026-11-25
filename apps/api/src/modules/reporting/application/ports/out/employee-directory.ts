export const EMPLOYEE_DIRECTORY = Symbol('EMPLOYEE_DIRECTORY');

export interface ReportEmployee {
  id: string;
  /** Empty when not set. */
  firstName: string;
  /** Empty when not set. */
  lastName: string;
}

export interface EmployeeDirectory {
  listAll(): Promise<ReportEmployee[]>;
}
