import { Module } from '@nestjs/common';
import { AuthController } from './adapters/in/http/auth.controller';
import { TypeormUserRepository } from './adapters/out/persistence/typeorm-user.repository';
import { BcryptPasswordHasher } from './adapters/out/security/bcrypt-password-hasher';
import { JwtTokenIssuer } from './adapters/out/security/jwt-token-issuer';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from './application/ports/out/password-hasher';
import { TOKEN_ISSUER, TokenIssuer } from './application/ports/out/token-issuer';
import {
  USER_REPOSITORY,
  UserRepository,
} from './application/ports/out/user.repository';
import { LoginUseCase } from './application/use-cases/login.use-case';

@Module({
  controllers: [AuthController],
  providers: [
    { provide: USER_REPOSITORY, useClass: TypeormUserRepository },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_ISSUER, useClass: JwtTokenIssuer },
    {
      provide: LoginUseCase,
      useFactory: (
        users: UserRepository,
        hasher: PasswordHasher,
        tokens: TokenIssuer,
      ) => new LoginUseCase(users, hasher, tokens),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_ISSUER],
    },
  ],
})
export class AuthModule {}
