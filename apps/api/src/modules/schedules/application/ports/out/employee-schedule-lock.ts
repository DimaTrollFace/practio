export const EMPLOYEE_SCHEDULE_LOCK = Symbol('EMPLOYEE_SCHEDULE_LOCK');

export interface EmployeeScheduleLock {
  // Call first inside TransactionRunner.run. Waits until no other transaction
  // is changing this employee's schedule; released on commit or rollback.
  lock(employeeId: string): Promise<void>;
}
