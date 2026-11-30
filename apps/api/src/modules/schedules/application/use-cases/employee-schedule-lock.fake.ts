import { EmployeeScheduleLock } from '../ports/out/employee-schedule-lock';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';

// Records locked employees. Like the Postgres lock, it fails outside a run.
export class FakeEmployeeScheduleLock implements EmployeeScheduleLock {
  readonly locked: string[] = [];

  constructor(
    private readonly transactions: FakeTransactionRunner,
    private readonly onLock: () => void = () => undefined,
  ) {}

  async lock(employeeId: string): Promise<void> {
    if (!this.transactions.isActive) {
      throw new Error('lock called outside a transaction');
    }
    this.locked.push(employeeId);
    this.onLock();
  }
}
