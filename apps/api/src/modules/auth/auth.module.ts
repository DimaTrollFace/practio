import { Module } from '@nestjs/common';
import { PasswordHasherPort } from './application/ports/password-hasher.port';
import { TokenIssuerPort } from './application/ports/token-issuer.port';
import { UserRepositoryPort } from './application/ports/user-repository.port';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { PasswordHasherAdapter } from './infrastructure/adapters/password-hasher.adapter';
import { TokenIssuerAdapter } from './infrastructure/adapters/token-issuer.adapter';
import { TypeormUserRepository } from './infrastructure/adapters/typeorm-user.repository';
import { AuthController } from './presentation/http/auth.controller';

@Module({
  controllers: [AuthController],
  providers: [
    LoginUseCase,
    { provide: UserRepositoryPort, useClass: TypeormUserRepository },
    { provide: PasswordHasherPort, useClass: PasswordHasherAdapter },
    { provide: TokenIssuerPort, useClass: TokenIssuerAdapter },
  ],
})
export class AuthModule {}
