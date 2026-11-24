import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { EmployeeScheduleLock } from '../../../application/ports/out/employee-schedule-lock';

// A transaction-scoped advisory lock per employee. Postgres releases it on
// commit or rollback, so it serializes the overlap check and the write.
@Injectable()
export class PostgresEmployeeScheduleLock implements EmployeeScheduleLock {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  async lock(employeeId: string): Promise<void> {
    // Outside a transaction the lock would be released right away and
    // protect nothing.
    if (!this.txHost.isTransactionActive()) {
      throw new Error(
        'EmployeeScheduleLock.lock must run inside a transaction',
      );
    }

    await this.txHost.tx.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
      `working-schedule:${employeeId}`,
    ]);
  }
}
