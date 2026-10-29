import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AuthController } from './adapters/in/http/auth.controller';
import { BcryptPasswordHasher } from './adapters/out/security/bcrypt-password-hasher';
import { JwtTokenIssuer } from './adapters/out/security/jwt-token-issuer';
import { UsersModuleUserLookup } from './adapters/out/users/users-module-user-lookup';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from './application/ports/out/password-hasher';
import { TOKEN_ISSUER, TokenIssuer } from './application/ports/out/token-issuer';
import { USER_LOOKUP, UserLookup } from './application/ports/out/user-lookup';
import { LoginUseCase } from './application/use-cases/login.use-case';

@Module({
  imports: [UsersModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    { provide: USER_LOOKUP, useClass: UsersModuleUserLookup },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_ISSUER, useClass: JwtTokenIssuer },
    {
      provide: LoginUseCase,
      useFactory: (
        users: UserLookup,
        hasher: PasswordHasher,
        tokens: TokenIssuer,
      ) => new LoginUseCase(users, hasher, tokens),
      inject: [USER_LOOKUP, PASSWORD_HASHER, TOKEN_ISSUER],
    },
  ],
})
export class AuthModule {}
