import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import {
  ClsPluginTransactional,
  TransactionHost,
} from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { DataSource } from 'typeorm';

// For persistence specs: a TransactionHost over the spec's own DataSource,
// wired the same way as DatabaseModule.
export async function createTransactionHost(
  dataSource: DataSource,
): Promise<TransactionHost<TransactionalAdapterTypeOrm>> {
  const token = getDataSourceToken();
  const dataSourceModule = {
    module: class SpecDataSourceModule {},
    providers: [{ provide: token, useValue: dataSource }],
    exports: [token],
  };
  const moduleRef = await Test.createTestingModule({
    imports: [
      ClsModule.forRoot({
        plugins: [
          new ClsPluginTransactional({
            imports: [dataSourceModule],
            adapter: new TransactionalAdapterTypeOrm({
              dataSourceToken: token,
            }),
          }),
        ],
      }),
    ],
  }).compile();
  await moduleRef.init();

  return moduleRef.get(TransactionHost);
}
