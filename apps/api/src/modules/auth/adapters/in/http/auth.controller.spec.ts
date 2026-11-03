import { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';
import { LoginUseCase } from '../../../application/use-cases/login.use-case';
import { RotateRefreshTokenUseCase } from '../../../application/use-cases/rotate-refresh-token.use-case';
import { AuthController } from './auth.controller';

const issued: AuthTokens = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  refreshTokenExpiresAt: new Date('2026-11-09T00:00:00.000Z'),
};

const rotated: AuthTokens = {
  accessToken: 'new-access-token',
  refreshToken: 'new-refresh-token',
  refreshTokenExpiresAt: new Date('2026-11-16T00:00:00.000Z'),
};

const NOW = new Date('2026-11-02T12:00:00.000Z');

function refreshCookieOptions(secure: boolean, expiresAt: Date) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/api/auth',
    maxAge: expiresAt.getTime() - NOW.getTime(),
  };
}

function createController(nodeEnv: string) {
  const login = vi.fn().mockResolvedValue(issued);
  const rotate = vi.fn().mockResolvedValue(rotated);
  const controller = new AuthController(
    { execute: login } as unknown as LoginUseCase,
    { execute: rotate } as unknown as RotateRefreshTokenUseCase,
    { get: () => nodeEnv } as unknown as ConfigService,
  );

  return { controller, login, rotate };
}

function cookieResponse() {
  const response = { cookie: vi.fn() };

  return response as typeof response & Response;
}

describe('AuthController', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the access token and sets the refresh token as a cookie', async () => {
    const { controller, login } = createController('test');
    const response = cookieResponse();
    const body = { email: 'ada@example.com', password: 'secret' };

    await expect(
      controller.login(body, { cookies: {} } as Request, response),
    ).resolves.toEqual({
      accessToken: issued.accessToken,
    });

    expect(login).toHaveBeenCalledWith(body);
    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      issued.refreshToken,
      refreshCookieOptions(false, issued.refreshTokenExpiresAt),
    );
  });

  it('marks the refresh cookie secure in production', async () => {
    const { controller } = createController('production');
    const response = cookieResponse();

    await controller.login(
      { email: 'ada@example.com', password: 'secret' },
      { cookies: {} } as Request,
      response,
    );

    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      issued.refreshToken,
      refreshCookieOptions(true, issued.refreshTokenExpiresAt),
    );
  });

  it.each([
    ['missing', {}],
    ['empty', { refreshToken: '' }],
    ['not a string', { refreshToken: 42 }],
  ])(
    'rejects refresh when the refresh cookie is %s',
    async (_label, cookies) => {
      const { controller, rotate } = createController('test');
      const response = cookieResponse();

      await expect(
        controller.refresh({ cookies } as Request, response),
      ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

      expect(rotate).not.toHaveBeenCalled();
      expect(response.cookie).not.toHaveBeenCalled();
    },
  );

  it('passes this browser`s refresh cookie into login', async () => {
    const { controller, login } = createController('test');
    const response = cookieResponse();
    const body = { email: 'ada@example.com', password: 'secret' };

    await controller.login(
      body,
      { cookies: { refreshToken: 'old-token' } } as Request,
      response,
    );

    expect(login).toHaveBeenCalledWith({ ...body, refreshToken: 'old-token' });
  });

  it('rotates the refresh cookie and returns the new access token', async () => {
    const { controller, rotate } = createController('test');
    const response = cookieResponse();

    await expect(
      controller.refresh(
        { cookies: { refreshToken: 'current-refresh' } } as Request,
        response,
      ),
    ).resolves.toEqual({ accessToken: rotated.accessToken });

    expect(rotate).toHaveBeenCalledWith('current-refresh');
    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      rotated.refreshToken,
      refreshCookieOptions(false, rotated.refreshTokenExpiresAt),
    );
  });
});
