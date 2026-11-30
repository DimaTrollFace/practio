import {
  AppointmentBookingLock,
  BookingLockKeys,
} from '../ports/out/appointment-booking-lock';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';

// Records each lock call. Like the Postgres lock, it fails outside a run.
export class FakeAppointmentBookingLock implements AppointmentBookingLock {
  readonly locked: BookingLockKeys[] = [];

  constructor(private readonly transactions: FakeTransactionRunner) {}

  async lock(keys: BookingLockKeys): Promise<void> {
    if (!this.transactions.isActive) {
      throw new Error('lock called outside a transaction');
    }
    this.locked.push(keys);
  }
}
