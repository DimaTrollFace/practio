import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '../modules/auth/auth.module';
import { DatabaseModule } from '../shared/database/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/api/.env', '.env'],
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot({
      errorMessage: 'Too Many Requests',
      throttlers: [
        {
          name: 'login-ip',
          ttl: 900_000,
          limit: 20,
        },
        {
          name: 'login-email',
          ttl: 900_000,
          limit: 5,
        },
        {
          name: 'reset-ip',
          ttl: 900_000,
          limit: 20,
        },
        {
          name: 'reset-email',
          ttl: 900_000,
          limit: 5,
        },
      ],
    }),
    DatabaseModule,
    AuthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
