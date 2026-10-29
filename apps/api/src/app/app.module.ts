import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '../modules/auth/auth.module';
import { DatabaseModule } from '../shared/database/database.module';

@Module({
  imports: [
    ThrottlerModule.forRoot({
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
        }
      ]
    }
    ),
    DatabaseModule,
    AuthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
