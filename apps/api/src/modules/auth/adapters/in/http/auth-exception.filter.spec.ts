import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidPasswordResetTokenError } from '../../../domain/errors/invalid-password-reset-token.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { PasswordUnchangedError } from '../../../domain/errors/password-unchanged.error';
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
      code: 'INVALID_CREDENTIALS',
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
      code: 'INVALID_REFRESH_TOKEN',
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
      code: 'USER_NOT_FOUND',
      message: 'User not found',
    });
  });

  it('maps an invalid reset token to 400', () => {
    const filter = new AuthExceptionFilter();
    const { host, sent } = createHttpHost();

    filter.catch(new InvalidPasswordResetTokenError(), host);

    expect(sent.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(sent.body).toEqual({
      statusCode: HttpStatus.BAD_REQUEST,
      code: 'INVALID_PASSWORD_RESET_TOKEN',
      message: 'Invalid or expired reset token.',
    });
  });

  it('maps an unchanged password to 400', () => {
    const filter = new AuthExceptionFilter();
    const { host, sent } = createHttpHost();

    filter.catch(new PasswordUnchangedError(), host);

    expect(sent.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(sent.body).toEqual({
      statusCode: HttpStatus.BAD_REQUEST,
      code: 'PASSWORD_UNCHANGED',
      message: 'Choose a different password.',
    });
  });
});
