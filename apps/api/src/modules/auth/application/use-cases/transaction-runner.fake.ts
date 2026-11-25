import { TransactionRunner } from '../../../../shared/transaction-runner';

// Runs work as is and tracks whether a run is in progress.
export class FakeTransactionRunner implements TransactionRunner {
  isActive = false;

  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.isActive) return work();

    this.isActive = true;
    try {
      return await work();
    } finally {
      this.isActive = false;
    }
  }
}
