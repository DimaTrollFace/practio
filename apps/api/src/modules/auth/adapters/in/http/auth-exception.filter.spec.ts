import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { AuthExceptionFilter } from './auth-exception.filter';

function captureResponse() {
  const response = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  return { response, host };
}

describe('AuthExceptionFilter', () => {
  it.each([
    new InvalidCredentialsError(),
    new InvalidRefreshTokenError(),
  ])('maps $name to 401', (error) => {
    const filter = new AuthExceptionFilter();
    const { response, host } = captureResponse();

    filter.catch(error, host);

    expect(response.status).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: HttpStatus.UNAUTHORIZED,
      message: error.message,
    });
  });
});
