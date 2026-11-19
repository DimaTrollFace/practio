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

// The status for each code; the e2e suite checks the same bodies over HTTP.
describe('AuthExceptionFilter', () => {
  it.each([
    [
      new InvalidCredentialsError(),
      HttpStatus.UNAUTHORIZED,
      'INVALID_CREDENTIALS',
      'Invalid credentials',
    ],
    [
      new InvalidRefreshTokenError(),
      HttpStatus.UNAUTHORIZED,
      'INVALID_REFRESH_TOKEN',
      'Invalid refresh token',
    ],
    [
      new UserNotFoundError(),
      HttpStatus.UNAUTHORIZED,
      'USER_NOT_FOUND',
      'User not found',
    ],
    [
      new InvalidPasswordResetTokenError(),
      HttpStatus.BAD_REQUEST,
      'INVALID_PASSWORD_RESET_TOKEN',
      'Invalid or expired reset token.',
    ],
    [
      new PasswordUnchangedError(),
      HttpStatus.BAD_REQUEST,
      'PASSWORD_UNCHANGED',
      'Choose a different password.',
    ],
  ])('maps %s to %i %s', (error, statusCode, code, message) => {
    const { host, sent } = createHttpHost();

    new AuthExceptionFilter().catch(error, host);

    expect(sent).toEqual({ statusCode, body: { statusCode, code, message } });
  });
});
