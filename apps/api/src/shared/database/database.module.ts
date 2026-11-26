import { DynamicModule, Global, Module } from '@nestjs/common';
import { TypeOrmModule, getDataSourceToken } from '@nestjs/typeorm';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import type { DataSourceOptions } from 'typeorm';
import { TRANSACTION_RUNNER } from '../transaction-runner';
import { ClsTransactionRunner } from './cls-transaction-runner';

export interface DatabaseModuleOptions {
  // Called when the connection opens, after ConfigModule has loaded .env.
  createOptions: () => DataSourceOptions;
}

@Global()
@Module({})
export class DatabaseModule {
  static forRoot({ createOptions }: DatabaseModuleOptions): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [
        TypeOrmModule.forRootAsync({
          useFactory: () => ({
            ...createOptions(),
            // Brings the schema up to date before the app takes requests.
            migrationsRun: true,
          }),
        }),
        // Keeps the active transaction per request, so every adapter that
        // reads TransactionHost#tx joins it.
        ClsModule.forRoot({
          global: true,
          middleware: { mount: true },
          plugins: [
            new ClsPluginTransactional({
              imports: [TypeOrmModule],
              adapter: new TransactionalAdapterTypeOrm({
                dataSourceToken: getDataSourceToken(),
              }),
            }),
          ],
        }),
      ],
      providers: [
        ClsTransactionRunner,
        { provide: TRANSACTION_RUNNER, useExisting: ClsTransactionRunner },
      ],
      exports: [TRANSACTION_RUNNER],
    };
  }
}
