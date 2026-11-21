import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import {
  AccessTokenGuard,
  AuthModule,
  PermissionsGuard,
} from '../modules/auth/auth.module';
import { ClinicSettingsModule } from '../modules/clinic-settings/clinic-settings.module';
import { GendersModule } from '../modules/genders/genders.module';
import { PatientsModule } from '../modules/patients/patients.module';
import { SchedulesModule } from '../modules/schedules/schedules.module';
import { UsersModule } from '../modules/users/users.module';
import { DatabaseModule } from '../shared/database/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/api/.env', '.env'],
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const ipLimit = readIpLimit(config);

        return {
          errorMessage: 'Too Many Requests',
          throttlers: [
            { name: 'login-ip', ttl: 900_000, limit: ipLimit },
            { name: 'login-email', ttl: 900_000, limit: 5 },
            { name: 'reset-ip', ttl: 900_000, limit: ipLimit },
            { name: 'reset-email', ttl: 900_000, limit: 5 },
          ],
        };
      },
    }),
    DatabaseModule,
    AuthModule,
    UsersModule,
    SchedulesModule,
    ClinicSettingsModule,
    GendersModule,
    PatientsModule,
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

const DEFAULT_IP_LIMIT = 20;

// Requests per IP per 15 minutes, for login and for reset. The e2e server
// raises it: every test comes from one IP. Per-email limits stay fixed.
function readIpLimit(config: ConfigService): number {
  const limit = Number(config.get('THROTTLE_IP_LIMIT', DEFAULT_IP_LIMIT));
  if (!Number.isSafeInteger(limit) || limit <= 0) {
    throw new Error('THROTTLE_IP_LIMIT must be a positive integer');
  }

  return limit;
}
