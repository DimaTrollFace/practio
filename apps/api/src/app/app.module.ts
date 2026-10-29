import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '../modules/auth/auth.module';
import { DatabaseModule } from '../shared/database/database.module';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60_000,
          limit: 20,
        },
        {
          name: 'login-email',
          ttl: 60_000,
          limit: 3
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
