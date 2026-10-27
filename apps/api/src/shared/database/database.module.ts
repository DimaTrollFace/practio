import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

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
  ],
})
export class DatabaseModule {}
