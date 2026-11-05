import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { UserNotFoundError } from '../../../domain/errors/user-not-found.error';
import { AuthExceptionFilter } from './auth-exception.filter';

function createHttpHost() {
  const sent: { statusCode?: number; body?: unknown } = {};
  const response = {
    status(statusCode: number) {
      sent.statusCode = statusCode;
      return this;
    },
    json(body: unknown) {
      sent.body = body;
      return this;
    },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  return { host, sent };
}

describe('AuthExceptionFilter', () => {
  it('maps invalid credentials to 401 with the credentials message', () => {
    const filter = new AuthExceptionFilter();
    const { host, sent } = createHttpHost();

    filter.catch(new InvalidCredentialsError(), host);

    expect(sent.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    expect(sent.body).toEqual({
      statusCode: HttpStatus.UNAUTHORIZED,
      message: 'Invalid credentials',
    });
  });

  it('maps an invalid refresh token to 401 with the refresh-token message', () => {
    const filter = new AuthExceptionFilter();
    const { host, sent } = createHttpHost();

    filter.catch(new InvalidRefreshTokenError(), host);

    expect(sent.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    expect(sent.body).toEqual({
      statusCode: HttpStatus.UNAUTHORIZED,
      message: 'Invalid refresh token',
    });
  });

  it('maps a missing account to 401 with the user-not-found message', () => {
    const filter = new AuthExceptionFilter();
    const { host, sent } = createHttpHost();

    filter.catch(new UserNotFoundError(), host);

    expect(sent.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    expect(sent.body).toEqual({
      statusCode: HttpStatus.UNAUTHORIZED,
      message: 'User not found',
    });
  });
});
