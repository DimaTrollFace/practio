export const TRANSACTION_RUNNER = Symbol('TRANSACTION_RUNNER');

export interface TransactionRunner {
  // Runs work in one transaction. Repositories called inside join it, and a
  // throw rolls it back. A nested run joins the outer transaction.
  run<T>(work: () => Promise<T>): Promise<T>;
}
