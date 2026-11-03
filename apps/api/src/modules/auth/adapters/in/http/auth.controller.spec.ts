import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';
import { LoginUseCase } from '../../../application/use-cases/login.use-case';
import { RotateRefreshTokenUseCase } from '../../../application/use-cases/rotate-refresh-token.use-case';
import { REFRESH_TOKEN_TTL_SECONDS } from '../../out/security/jwt-token-issuer';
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

function refreshCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/api/auth/refresh',
    maxAge: REFRESH_TOKEN_TTL_SECONDS * 1000,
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
  it('returns the access token and sets the refresh token as a cookie', async () => {
    const { controller, login } = createController('test');
    const response = cookieResponse();
    const body = { email: 'ada@example.com', password: 'secret' };

    await expect(controller.login(body, response)).resolves.toEqual({
      accessToken: issued.accessToken,
    });

    expect(login).toHaveBeenCalledWith(body);
    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      issued.refreshToken,
      refreshCookieOptions(false),
    );
  });

  it('marks the refresh cookie secure in production', async () => {
    const { controller } = createController('production');
    const response = cookieResponse();

    await controller.login(
      { email: 'ada@example.com', password: 'secret' },
      response,
    );

    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      issued.refreshToken,
      refreshCookieOptions(true),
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
      refreshCookieOptions(false),
    );
  });
});
