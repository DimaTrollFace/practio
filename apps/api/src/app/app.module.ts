import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import {
  AccessTokenGuard,
  AuthModule,
  PermissionsGuard,
} from '../modules/auth/auth.module';
import { UsersModule } from '../modules/users/users.module';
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
    UsersModule,
  ],
  controllers: [],
  providers: [
    // Every route needs an access token unless it is marked @Public().
    { provide: APP_GUARD, useExisting: AccessTokenGuard },
    // Then the token's role must grant any @RequirePermissions() on the route.
    { provide: APP_GUARD, useExisting: PermissionsGuard },
  ],
})
export class AppModule {}
