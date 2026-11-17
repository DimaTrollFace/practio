import { Role } from '@practio/permissions';
import 'reflect-metadata';
import { HttpStatus, Logger } from '@nestjs/common';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { AccessTokenClaims } from '../../../application/ports/out/access-token-reader';
import {
  CurrentUser,
  GetCurrentUserUseCase,
} from '../../../application/use-cases/get-current-user.use-case';
import {
  LoginCommand,
  LoginUseCase,
} from '../../../application/use-cases/login.use-case';
import { LogoutUseCase } from '../../../application/use-cases/logout.use-case';
import {
  RequestPasswordResetCommand,
  RequestPasswordResetUseCase,
} from '../../../application/use-cases/request-password-reset.use-case';
import {
  ResetPasswordCommand,
  ResetPasswordUseCase,
} from '../../../application/use-cases/reset-password.use-case';
import { RotateRefreshTokenUseCase } from '../../../application/use-cases/rotate-refresh-token.use-case';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { UserNotFoundError } from '../../../domain/errors/user-not-found.error';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';
import { AccessTokenGuard } from './access-token.guard';
import { AuthController } from './auth.controller';
import { FORGOT_PASSWORD_RESPONSE_MESSAGE } from './dto/forgot-password.response.dto';

const NOW_MS = Date.parse('2026-11-02T12:00:00.000Z');
const ISSUED_EXPIRES_MS = Date.parse('2026-11-09T00:00:00.000Z');
const ROTATED_EXPIRES_MS = Date.parse('2026-11-16T00:00:00.000Z');
const EXPIRED_MS = Date.parse('2026-11-01T00:00:00.000Z');
const CURRENT_REFRESH_TOKEN = 'current-refresh';

let testingModule: TestingModule | undefined;

function loginCommand(overrides: Partial<LoginCommand> = {}): LoginCommand {
  return {
    email: 'ada@example.com',
    password: 'secret',
    ...overrides,
  };
}

function authTokens(overrides: Partial<AuthTokens> = {}): AuthTokens {
  return {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    refreshTokenExpiresAt: new Date(ISSUED_EXPIRES_MS),
    ...overrides,
  };
}

function rotatedAuthTokens(): AuthTokens {
  return authTokens({
    accessToken: 'new-access-token',
    refreshToken: 'new-refresh-token',
    refreshTokenExpiresAt: new Date(ROTATED_EXPIRES_MS),
  });
}

function refreshCookieBase(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/api/auth',
  };
}

interface ExpectedRefreshCookieInput {
  secure: boolean;
  expiresAt: Date;
}

function expectedRefreshCookie(input: ExpectedRefreshCookieInput) {
  const remainingMs = input.expiresAt.getTime() - NOW_MS;

  return {
    ...refreshCookieBase(input.secure),
    maxAge: remainingMs > 0 ? remainingMs : 0,
  };
}

function cookieResponse() {
  const response = { cookie: vi.fn(), clearCookie: vi.fn() };

  return response as typeof response & Response;
}

function refreshRequest(cookies: Record<string, unknown>): Request {
  return { cookies } as unknown as Request;
}

function declaredHttpStatus(handler: object): unknown {
  return Reflect.getMetadata(HTTP_CODE_METADATA, handler);
}

async function createController(nodeEnv: string) {
  const issued = authTokens();
  const rotated = rotatedAuthTokens();
  const login = vi.fn<(command: LoginCommand) => Promise<AuthTokens>>();
  const requestPasswordReset =
    vi.fn<(command: RequestPasswordResetCommand) => Promise<void>>();
  const resetPassword =
    vi.fn<(command: ResetPasswordCommand) => Promise<void>>();
  const rotate = vi.fn<(refreshToken: string) => Promise<AuthTokens>>();
  const logout = vi.fn<(refreshToken: string | undefined) => Promise<void>>();
  const getCurrentUser = vi.fn<(userId: string) => Promise<CurrentUser>>();
  login.mockResolvedValue(issued);
  requestPasswordReset.mockResolvedValue(undefined);
  resetPassword.mockResolvedValue(undefined);
  rotate.mockResolvedValue(rotated);
  logout.mockResolvedValue(undefined);
  getCurrentUser.mockResolvedValue({
    id: 'user-1',
    email: 'ada@example.com',
    firstName: 'Ada',
    lastName: 'Lovelace',
    role: Role.Doctor,
  });

  testingModule = await Test.createTestingModule({
    controllers: [AuthController],
    providers: [
      { provide: LoginUseCase, useValue: { execute: login } },
      {
        provide: RequestPasswordResetUseCase,
        useValue: { execute: requestPasswordReset },
      },
      { provide: ResetPasswordUseCase, useValue: { execute: resetPassword } },
      { provide: RotateRefreshTokenUseCase, useValue: { execute: rotate } },
      { provide: LogoutUseCase, useValue: { execute: logout } },
      { provide: GetCurrentUserUseCase, useValue: { execute: getCurrentUser } },
      {
        provide: ConfigService,
        useValue: {
          get: (key: string) => (key === 'NODE_ENV' ? nodeEnv : undefined),
        },
      },
    ],
  })
    .overrideGuard(ThrottlerGuard)
    .useValue({ canActivate: () => true })
    .overrideGuard(AccessTokenGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: testingModule.get(AuthController),
    login,
    requestPasswordReset,
    resetPassword,
    rotate,
    logout,
    getCurrentUser,
    issued,
    rotated,
  };
}

function accessTokenClaims(
  overrides: Partial<AccessTokenClaims> = {},
): AccessTokenClaims {
  return {
    userId: 'user-1',
    email: 'stale@example.com',
    role: Role.Doctor,
    ...overrides,
  };
}

describe('AuthController', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW_MS);
  });

  afterEach(async () => {
    vi.useRealTimers();
    await testingModule?.close();
    testingModule = undefined;
  });

  it('returns the account stored for the access-token id', async () => {
    const { controller, login, rotate, logout, getCurrentUser } =
      await createController('test');
    const currentUser = {
      id: 'user-1',
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      role: Role.Doctor,
    };
    getCurrentUser.mockResolvedValue(currentUser);

    await expect(controller.me(accessTokenClaims())).resolves.toEqual(
      currentUser,
    );

    expect(getCurrentUser).toHaveBeenCalledWith('user-1');
    expect(login).not.toHaveBeenCalled();
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it('propagates a missing account from the current-user lookup', async () => {
    const { controller, login, rotate, logout, getCurrentUser } =
      await createController('test');
    getCurrentUser.mockRejectedValue(new UserNotFoundError());

    await expect(controller.me(accessTokenClaims())).rejects.toBeInstanceOf(
      UserNotFoundError,
    );

    expect(getCurrentUser).toHaveBeenCalledWith('user-1');
    expect(login).not.toHaveBeenCalled();
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it('accepts a reset request with the same message for every email', async () => {
    const { controller, login, requestPasswordReset, rotate, logout } =
      await createController('test');
    const command = { email: 'ada@example.com' };

    expect(controller.forgotPassword(command)).toEqual({
      message: FORGOT_PASSWORD_RESPONSE_MESSAGE,
    });

    expect(declaredHttpStatus(controller.forgotPassword)).toBe(
      HttpStatus.ACCEPTED,
    );
    expect(requestPasswordReset).toHaveBeenCalledWith(command);
    expect(login).not.toHaveBeenCalled();
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it('answers a reset request before the use case finishes', async () => {
    const { controller, requestPasswordReset } = await createController('test');
    requestPasswordReset.mockReturnValue(new Promise<void>(() => undefined));

    expect(controller.forgotPassword({ email: 'ada@example.com' })).toEqual({
      message: FORGOT_PASSWORD_RESPONSE_MESSAGE,
    });
    expect(requestPasswordReset).toHaveBeenCalledOnce();
  });

  it('still accepts a reset request whose processing fails, and logs no email', async () => {
    const { controller, requestPasswordReset } = await createController('test');
    const logged = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    requestPasswordReset.mockRejectedValue(new Error('database down'));

    expect(controller.forgotPassword({ email: 'ada@example.com' })).toEqual({
      message: FORGOT_PASSWORD_RESPONSE_MESSAGE,
    });
    await vi.waitFor(() => expect(logged).toHaveBeenCalledOnce());

    expect(logged.mock.calls[0]?.[0]).toBe('Password reset request failed');
    expect(JSON.stringify(logged.mock.calls)).not.toContain('ada@example.com');
    logged.mockRestore();
  });

  it('resets the password with an empty body', async () => {
    const { controller, login, resetPassword, rotate, logout } =
      await createController('test');
    const command = { token: 'raw-token', password: 'new-secret' };

    await expect(controller.resetPassword(command)).resolves.toBeUndefined();

    expect(declaredHttpStatus(controller.resetPassword)).toBe(
      HttpStatus.NO_CONTENT,
    );
    expect(resetPassword).toHaveBeenCalledWith(command);
    expect(login).not.toHaveBeenCalled();
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it('returns the access token and sets the refresh token as a cookie', async () => {
    const { controller, login, rotate, logout, issued } =
      await createController('test');
    const command = loginCommand();
    const response = cookieResponse();

    await expect(controller.login(command, response)).resolves.toEqual({
      accessToken: issued.accessToken,
    });

    expect(declaredHttpStatus(controller.login)).toBe(HttpStatus.OK);
    expect(login).toHaveBeenCalledWith(command);
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
    expect(response.clearCookie).not.toHaveBeenCalled();
    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      issued.refreshToken,
      expectedRefreshCookie({
        secure: false,
        expiresAt: issued.refreshTokenExpiresAt,
      }),
    );
  });

  it('marks the refresh cookie secure in production', async () => {
    const { controller, issued } = await createController('production');
    const response = cookieResponse();

    await controller.login(loginCommand(), response);

    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      issued.refreshToken,
      expectedRefreshCookie({
        secure: true,
        expiresAt: issued.refreshTokenExpiresAt,
      }),
    );
  });

  it('does not set a refresh cookie when login is rejected', async () => {
    const { controller, login, rotate, logout } =
      await createController('test');
    const command = loginCommand();
    const response = cookieResponse();
    login.mockRejectedValue(new InvalidCredentialsError());

    await expect(controller.login(command, response)).rejects.toBeInstanceOf(
      InvalidCredentialsError,
    );

    expect(login).toHaveBeenCalledWith(command);
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.clearCookie).not.toHaveBeenCalled();
  });

  it('sets a zero maxAge when the refresh token has already expired', async () => {
    const { controller, login } = await createController('test');
    const issued = authTokens({
      refreshTokenExpiresAt: new Date(EXPIRED_MS),
    });
    const response = cookieResponse();
    login.mockResolvedValue(issued);

    await controller.login(loginCommand(), response);

    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      issued.refreshToken,
      expectedRefreshCookie({
        secure: false,
        expiresAt: issued.refreshTokenExpiresAt,
      }),
    );
  });

  it.each([
    ['missing', {}],
    ['empty', { refreshToken: '' }],
    ['not a string', { refreshToken: 42 }],
  ])(
    'rejects refresh when the refresh cookie is %s',
    async (_label, cookies) => {
      const { controller, login, rotate, logout } =
        await createController('test');
      const response = cookieResponse();

      await expect(
        controller.refresh(refreshRequest(cookies), response),
      ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

      expect(login).not.toHaveBeenCalled();
      expect(rotate).not.toHaveBeenCalled();
      expect(logout).not.toHaveBeenCalled();
      expect(response.cookie).not.toHaveBeenCalled();
      expect(response.clearCookie).not.toHaveBeenCalled();
    },
  );

  it('rotates the refresh cookie and returns the new access token', async () => {
    const { controller, login, rotate, logout, rotated } =
      await createController('test');
    const response = cookieResponse();

    await expect(
      controller.refresh(
        refreshRequest({ refreshToken: CURRENT_REFRESH_TOKEN }),
        response,
      ),
    ).resolves.toEqual({ accessToken: rotated.accessToken });

    expect(declaredHttpStatus(controller.refresh)).toBe(HttpStatus.OK);
    expect(login).not.toHaveBeenCalled();
    expect(rotate).toHaveBeenCalledWith(CURRENT_REFRESH_TOKEN);
    expect(logout).not.toHaveBeenCalled();
    expect(response.clearCookie).not.toHaveBeenCalled();
    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      rotated.refreshToken,
      expectedRefreshCookie({
        secure: false,
        expiresAt: rotated.refreshTokenExpiresAt,
      }),
    );
  });

  it('does not replace the refresh cookie when rotation is rejected', async () => {
    const { controller, login, rotate, logout } =
      await createController('test');
    const response = cookieResponse();
    rotate.mockRejectedValue(new InvalidRefreshTokenError());

    await expect(
      controller.refresh(
        refreshRequest({ refreshToken: CURRENT_REFRESH_TOKEN }),
        response,
      ),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(login).not.toHaveBeenCalled();
    expect(rotate).toHaveBeenCalledWith(CURRENT_REFRESH_TOKEN);
    expect(logout).not.toHaveBeenCalled();
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.clearCookie).not.toHaveBeenCalled();
  });

  it('revokes the presented refresh session and clears the refresh cookie', async () => {
    const { controller, login, rotate, logout } =
      await createController('test');
    const response = cookieResponse();

    await expect(
      controller.logout(
        refreshRequest({ refreshToken: CURRENT_REFRESH_TOKEN }),
        response,
      ),
    ).resolves.toBeUndefined();

    expect(declaredHttpStatus(controller.logout)).toBe(HttpStatus.NO_CONTENT);
    expect(login).not.toHaveBeenCalled();
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).toHaveBeenCalledWith(CURRENT_REFRESH_TOKEN);
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.clearCookie).toHaveBeenCalledWith(
      'refreshToken',
      refreshCookieBase(false),
    );
  });

  it('marks the cleared refresh cookie secure in production', async () => {
    const { controller, logout } = await createController('production');
    const response = cookieResponse();

    await controller.logout(
      refreshRequest({ refreshToken: CURRENT_REFRESH_TOKEN }),
      response,
    );

    expect(logout).toHaveBeenCalledWith(CURRENT_REFRESH_TOKEN);
    expect(response.clearCookie).toHaveBeenCalledWith(
      'refreshToken',
      refreshCookieBase(true),
    );
  });

  it.each([
    ['missing', {}],
    ['empty', { refreshToken: '' }],
    ['not a string', { refreshToken: 42 }],
  ])(
    'clears the refresh cookie when the refresh cookie is %s',
    async (_label, cookies) => {
      const { controller, login, rotate, logout } =
        await createController('test');
      const response = cookieResponse();

      await expect(
        controller.logout(refreshRequest(cookies), response),
      ).resolves.toBeUndefined();

      expect(login).not.toHaveBeenCalled();
      expect(rotate).not.toHaveBeenCalled();
      expect(logout).toHaveBeenCalledWith(undefined);
      expect(response.cookie).not.toHaveBeenCalled();
      expect(response.clearCookie).toHaveBeenCalledWith(
        'refreshToken',
        refreshCookieBase(false),
      );
    },
  );

  it('does not clear the refresh cookie when logout is rejected', async () => {
    const { controller, login, rotate, logout } =
      await createController('test');
    const response = cookieResponse();
    const failure = new Error('revoke failed');
    logout.mockRejectedValue(failure);

    await expect(
      controller.logout(
        refreshRequest({ refreshToken: CURRENT_REFRESH_TOKEN }),
        response,
      ),
    ).rejects.toBe(failure);

    expect(login).not.toHaveBeenCalled();
    expect(rotate).not.toHaveBeenCalled();
    expect(logout).toHaveBeenCalledWith(CURRENT_REFRESH_TOKEN);
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.clearCookie).not.toHaveBeenCalled();
  });
});
