import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { TransactionRunner } from '../transaction-runner';

// withTransaction opens its own CLS context, so this also works outside an
// HTTP request (cron jobs, scripts, specs).
@Injectable()
export class ClsTransactionRunner implements TransactionRunner {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    return this.txHost.withTransaction(work);
  }
}
