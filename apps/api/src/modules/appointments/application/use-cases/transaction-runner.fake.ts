import { TransactionRunner } from '../../../../shared/transaction-runner';

// Runs work as is and tracks whether a run is in progress.
export class FakeTransactionRunner implements TransactionRunner {
  active = false;

  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.active) return work();

    this.active = true;
    try {
      return await work();
    } finally {
      this.active = false;
    }
  }
}
