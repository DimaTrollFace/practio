import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import {
  AppointmentBookingLock,
  BookingLockKeys,
} from '../../../application/ports/out/appointment-booking-lock';

// Transaction-scoped advisory locks, one per employee and per patient.
// Postgres releases them on commit or rollback, so they serialize the overlap
// check and the write.
@Injectable()
export class PostgresAppointmentBookingLock implements AppointmentBookingLock {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  async lock({ employeeIds, patientIds }: BookingLockKeys): Promise<void> {
    // Outside a transaction the locks would be released right away and
    // protect nothing.
    if (!this.txHost.isTransactionActive()) {
      throw new Error(
        'AppointmentBookingLock.lock must run inside a transaction',
      );
    }

    // Always the same order, so two transactions that share keys cannot each
    // hold one the other waits for.
    const keys = [
      ...new Set([
        ...employeeIds.map((id) => `appointment-employee:${id}`),
        ...patientIds.map((id) => `appointment-patient:${id}`),
      ]),
    ].sort();
    for (const key of keys) {
      await this.txHost.tx.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        key,
      ]);
    }
  }
}
