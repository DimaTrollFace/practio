import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Environment } from '../../shared/config/environment';
import {
  TRANSACTION_RUNNER,
  TransactionRunner,
} from '../../shared/transaction-runner';
import { UsersModule } from '../users/users.module';
import { AccessTokenGuard } from './adapters/in/http/access-token.guard';
import { PermissionsGuard } from './adapters/in/http/permissions.guard';
import { AuthController } from './adapters/in/http/auth.controller';
import { PurgeExpiredRefreshSessionsScheduler } from './adapters/in/schedule/purge-expired-refresh-sessions.scheduler';
import { EnvPasswordResetConfig } from './adapters/out/config/env-password-reset-config';
import { LoggingPasswordResetNotifier } from './adapters/out/mail/logging-password-reset-notifier';
import { SmtpPasswordResetNotifier } from './adapters/out/mail/smtp-password-reset-notifier';
import { PasswordResetTokenOrmEntity } from './adapters/out/persistence/password-reset-token.orm-entity';
import { RefreshSessionOrmEntity } from './adapters/out/persistence/refresh-session.orm-entity';
import { TypeOrmPasswordResetTokenRepository } from './adapters/out/persistence/typeorm-password-reset-token.repository';
import { TypeOrmRefreshSessionRepository } from './adapters/out/persistence/typeorm-refresh-session.repository';
import { BcryptPasswordHasher } from './adapters/out/security/bcrypt-password-hasher';
import { JwtTokenIssuer } from './adapters/out/security/jwt-token-issuer';
import { Sha256TokenDigest } from './adapters/out/security/sha256-token-digest';
import { UsersModulePasswordWriter } from './adapters/out/users/users-module-password-writer';
import { UsersModuleUserLookup } from './adapters/out/users/users-module-user-lookup';
import { ACCESS_TOKEN_READER } from './application/ports/out/access-token-reader';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from './application/ports/out/password-hasher';
import {
  REFRESH_SESSION_REPOSITORY,
  RefreshSessionRepository,
} from './application/ports/out/refresh-session.repository';
import {
  REFRESH_TOKEN_READER,
  RefreshTokenReader,
} from './application/ports/out/refresh-token-reader';
import {
  TOKEN_DIGEST,
  TokenDigest,
} from './application/ports/out/token-digest';
import {
  TOKEN_ISSUER,
  TokenIssuer,
} from './application/ports/out/token-issuer';
import { USER_LOOKUP, UserLookup } from './application/ports/out/user-lookup';
import {
  USER_PASSWORD_WRITER,
  UserPasswordWriter,
} from './application/ports/out/user-password-writer';
import {
  USER_PROFILE_LOOKUP,
  UserProfileLookup,
} from './application/ports/out/user-profile-lookup';
import {
  PASSWORD_RESET_CONFIG,
  PasswordResetConfig,
} from './application/ports/out/password-reset-config';
import {
  PASSWORD_RESET_NOTIFIER,
  PasswordResetNotifier,
} from './application/ports/out/password-reset-notifier';
import {
  PASSWORD_RESET_TOKEN_REPOSITORY,
  PasswordResetTokenRepository,
} from './application/ports/out/password-reset-token.repository';
import { ChangePasswordUseCase } from './application/use-cases/change-password.use-case';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user.use-case';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { LogoutUseCase } from './application/use-cases/logout.use-case';
import { PurgeExpiredRefreshSessionsUseCase } from './application/use-cases/purge-expired-refresh-sessions.use-case';
import { RequestPasswordResetUseCase } from './application/use-cases/request-password-reset.use-case';
import { ResetPasswordUseCase } from './application/use-cases/reset-password.use-case';
import { RotateRefreshTokenUseCase } from './application/use-cases/rotate-refresh-token.use-case';

@Module({
  imports: [
    UsersModule,
    JwtModule.register({}),
    TypeOrmModule.forFeature([
      RefreshSessionOrmEntity,
      PasswordResetTokenOrmEntity,
    ]),
  ],
  controllers: [AuthController],
  providers: [
    PurgeExpiredRefreshSessionsScheduler,
    JwtTokenIssuer,
    Sha256TokenDigest,
    AccessTokenGuard,
    PermissionsGuard,
    UsersModuleUserLookup,
    { provide: USER_LOOKUP, useExisting: UsersModuleUserLookup },
    { provide: USER_PROFILE_LOOKUP, useExisting: UsersModuleUserLookup },
    { provide: USER_PASSWORD_WRITER, useClass: UsersModulePasswordWriter },
    {
      provide: PASSWORD_RESET_NOTIFIER,
      inject: [ConfigService, PASSWORD_RESET_CONFIG],
      // Sends mail when SMTP_HOST is set, otherwise logs the link.
      useFactory: (
        config: ConfigService<Environment, true>,
        resetConfig: PasswordResetConfig,
      ): PasswordResetNotifier => {
        const smtpHost = config.get('SMTP_HOST', { infer: true });
        const isSmtpConfigured = smtpHost !== undefined;
        if (isSmtpConfigured) {
          return new SmtpPasswordResetNotifier(config, resetConfig);
        }

        return new LoggingPasswordResetNotifier(config);
      },
    },
    {
      provide: PASSWORD_RESET_CONFIG,
      useClass: EnvPasswordResetConfig,
    },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_ISSUER, useExisting: JwtTokenIssuer },
    { provide: REFRESH_TOKEN_READER, useExisting: JwtTokenIssuer },
    { provide: ACCESS_TOKEN_READER, useExisting: JwtTokenIssuer },
    { provide: TOKEN_DIGEST, useExisting: Sha256TokenDigest },
    {
      provide: REFRESH_SESSION_REPOSITORY,
      useClass: TypeOrmRefreshSessionRepository,
    },
    {
      provide: PASSWORD_RESET_TOKEN_REPOSITORY,
      useClass: TypeOrmPasswordResetTokenRepository,
    },
    {
      provide: GetCurrentUserUseCase,
      useFactory: (profiles: UserProfileLookup) =>
        new GetCurrentUserUseCase(profiles),
      inject: [USER_PROFILE_LOOKUP],
    },
    {
      provide: LoginUseCase,
      useFactory: (
        users: UserLookup,
        hasher: PasswordHasher,
        tokens: TokenIssuer,
        digest: TokenDigest,
        sessions: RefreshSessionRepository,
      ) => new LoginUseCase(users, hasher, tokens, digest, sessions),
      inject: [
        USER_LOOKUP,
        PASSWORD_HASHER,
        TOKEN_ISSUER,
        TOKEN_DIGEST,
        REFRESH_SESSION_REPOSITORY,
      ],
    },
    {
      provide: LogoutUseCase,
      useFactory: (
        refreshTokens: RefreshTokenReader,
        digest: TokenDigest,
        sessions: RefreshSessionRepository,
      ) => new LogoutUseCase(refreshTokens, digest, sessions),
      inject: [REFRESH_TOKEN_READER, TOKEN_DIGEST, REFRESH_SESSION_REPOSITORY],
    },
    {
      provide: RotateRefreshTokenUseCase,
      useFactory: (
        refreshTokens: RefreshTokenReader,
        digest: TokenDigest,
        sessions: RefreshSessionRepository,
        users: UserLookup,
        tokens: TokenIssuer,
      ) =>
        new RotateRefreshTokenUseCase(
          refreshTokens,
          digest,
          sessions,
          users,
          tokens,
        ),
      inject: [
        REFRESH_TOKEN_READER,
        TOKEN_DIGEST,
        REFRESH_SESSION_REPOSITORY,
        USER_LOOKUP,
        TOKEN_ISSUER,
      ],
    },
    {
      provide: PurgeExpiredRefreshSessionsUseCase,
      useFactory: (sessions: RefreshSessionRepository) =>
        new PurgeExpiredRefreshSessionsUseCase(sessions),
      inject: [REFRESH_SESSION_REPOSITORY],
    },
    {
      provide: RequestPasswordResetUseCase,
      useFactory: (
        users: UserLookup,
        resetTokens: PasswordResetTokenRepository,
        digest: TokenDigest,
        notifier: PasswordResetNotifier,
        config: PasswordResetConfig,
      ) =>
        new RequestPasswordResetUseCase(
          users,
          resetTokens,
          digest,
          notifier,
          config,
        ),
      inject: [
        USER_LOOKUP,
        PASSWORD_RESET_TOKEN_REPOSITORY,
        TOKEN_DIGEST,
        PASSWORD_RESET_NOTIFIER,
        PASSWORD_RESET_CONFIG,
      ],
    },
    {
      provide: ResetPasswordUseCase,
      useFactory: (
        resetTokens: PasswordResetTokenRepository,
        tokenDigest: TokenDigest,
        users: UserLookup,
        passwords: PasswordHasher,
        passwordWriter: UserPasswordWriter,
        sessions: RefreshSessionRepository,
        transactions: TransactionRunner,
      ) =>
        new ResetPasswordUseCase({
          resetTokens,
          tokenDigest,
          users,
          passwords,
          passwordWriter,
          sessions,
          transactions,
        }),
      inject: [
        PASSWORD_RESET_TOKEN_REPOSITORY,
        TOKEN_DIGEST,
        USER_LOOKUP,
        PASSWORD_HASHER,
        USER_PASSWORD_WRITER,
        REFRESH_SESSION_REPOSITORY,
        TRANSACTION_RUNNER,
      ],
    },
    {
      provide: ChangePasswordUseCase,
      useFactory: (
        users: UserLookup,
        passwords: PasswordHasher,
        tokenDigest: TokenDigest,
        sessions: RefreshSessionRepository,
        passwordWriter: UserPasswordWriter,
        transactions: TransactionRunner,
      ) =>
        new ChangePasswordUseCase({
          users,
          passwords,
          tokenDigest,
          sessions,
          passwordWriter,
          transactions,
        }),
      inject: [
        USER_LOOKUP,
        PASSWORD_HASHER,
        TOKEN_DIGEST,
        REFRESH_SESSION_REPOSITORY,
        USER_PASSWORD_WRITER,
        TRANSACTION_RUNNER,
      ],
    },
  ],
  // AppModule registers these guards globally.
  exports: [AccessTokenGuard, PermissionsGuard],
})
export class AuthModule {}

export { AccessTokenGuard, PermissionsGuard };
export { CurrentUser } from '../../shared/current-user';
export { Public } from '../../shared/public.decorator';
export type { AccessTokenClaims } from './application/ports/out/access-token-reader';
