import { Global, Module } from '@nestjs/common';
import { TypeOrmModule, getDataSourceToken } from '@nestjs/typeorm';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { TRANSACTION_RUNNER } from '../transaction-runner';
import { ClsTransactionRunner } from './cls-transaction-runner';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USER ?? 'practio',
        password: process.env.DB_PASSWORD ?? 'practio',
        database: process.env.DB_NAME ?? 'practio',
        autoLoadEntities: true,
        synchronize: process.env.DB_SYNCHRONIZE === 'true',
      }),
    }),
    // Keeps the active transaction per request, so every adapter that reads
    // TransactionHost#tx joins it.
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
})
export class DatabaseModule {}
