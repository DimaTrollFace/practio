import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { createDataSourceOptions } from '../database/data-source-options';
import {
  AccessTokenGuard,
  AuthModule,
  PermissionsGuard,
} from '../modules/auth/auth.module';
import { AppointmentsModule } from '../modules/appointments/appointments.module';
import { ClinicSettingsModule } from '../modules/clinic-settings/clinic-settings.module';
import { GendersModule } from '../modules/genders/genders.module';
import { PatientsModule } from '../modules/patients/patients.module';
import { ReportingModule } from '../modules/reporting/reporting.module';
import { SchedulesModule } from '../modules/schedules/schedules.module';
import { UsersModule } from '../modules/users/users.module';
import { DatabaseModule } from '../shared/database/database.module';
import { outsideGroup, userOrIpTracker } from '../shared/throttle';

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
        const defaultLimit = readPositiveInt({
          config,
          key: 'THROTTLE_DEFAULT_LIMIT',
          fallback: DEFAULT_LIMIT,
        });
        const ipLimit = readPositiveInt({
          config,
          key: 'THROTTLE_IP_LIMIT',
          fallback: DEFAULT_IP_LIMIT,
        });
        const checkIsOutsideLogin = outsideGroup('login');
        const checkIsOutsideReset = outsideGroup('reset');

        return {
          errorMessage: 'Too Many Requests',
          throttlers: [
            // Every route, per user when signed in and per IP otherwise.
            {
              name: 'default',
              ttl: 60_000,
              limit: defaultLimit,
              getTracker: userOrIpTracker,
            },
            // Only on routes tagged @ThrottleGroup('login' | 'reset').
            {
              name: 'login-ip',
              ttl: 900_000,
              limit: ipLimit,
              skipIf: checkIsOutsideLogin,
            },
            {
              name: 'login-email',
              ttl: 900_000,
              limit: 5,
              skipIf: checkIsOutsideLogin,
            },
            {
              name: 'reset-ip',
              ttl: 900_000,
              limit: ipLimit,
              skipIf: checkIsOutsideReset,
            },
            {
              name: 'reset-email',
              ttl: 900_000,
              limit: 5,
              skipIf: checkIsOutsideReset,
            },
          ],
        };
      },
    }),
    DatabaseModule.forRoot({ createOptions: createDataSourceOptions }),
    AuthModule,
    UsersModule,
    SchedulesModule,
    ClinicSettingsModule,
    GendersModule,
    PatientsModule,
    AppointmentsModule,
    ReportingModule,
  ],
  controllers: [],
  providers: [
    // Every route needs an access token unless it is marked @Public().
    { provide: APP_GUARD, useExisting: AccessTokenGuard },
    // Then the token's role must grant any @RequirePermissions() on the route.
    { provide: APP_GUARD, useExisting: PermissionsGuard },
    // Last, so the signed-in user is known and is counted by ID.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}

// Requests per caller per minute, on every route. The e2e server raises it:
// every test runs as a few users from one IP.
const DEFAULT_LIMIT = 120;
// Requests per IP per 15 minutes, for login and for reset. The e2e server
// raises it too. Per-email limits stay fixed.
const DEFAULT_IP_LIMIT = 20;

interface ReadPositiveIntInput {
  config: ConfigService;
  key: string;
  fallback: number;
}

function readPositiveInt({ config, key, fallback }: ReadPositiveIntInput) {
  const value = Number(config.get(key, fallback));
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${key} must be a positive integer`);
  }

  return value;
}
