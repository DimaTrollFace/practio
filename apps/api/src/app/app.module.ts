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
import { Environment, validateEnvironment } from '../shared/config/environment';
import { DatabaseModule } from '../shared/database/database.module';
import {
  LOGIN_EMAIL_IP_LIMIT,
  LOGIN_EMAIL_LIMIT,
  outsideGroup,
  userOrIpTracker,
} from '../shared/throttle';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/api/.env', '.env'],
      // Fails startup with a list of every invalid variable.
      validate: validateEnvironment,
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) => {
        const defaultLimit = config.get('THROTTLE_DEFAULT_LIMIT', {
          infer: true,
        });
        const ipLimit = config.get('THROTTLE_IP_LIMIT', { infer: true });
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
            // One client guessing at one account. Keyed by email and IP, so
            // an attacker's failures do not lock the owner out.
            {
              name: 'login-email-ip',
              ttl: 900_000,
              limit: LOGIN_EMAIL_IP_LIMIT,
              skipIf: checkIsOutsideLogin,
            },
            // A ceiling per account for guesses spread over many IPs.
            {
              name: 'login-email',
              ttl: 900_000,
              limit: LOGIN_EMAIL_LIMIT,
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
