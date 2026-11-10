import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidPasswordResetTokenError } from '../../../domain/errors/invalid-password-reset-token.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { PasswordUnchangedError } from '../../../domain/errors/password-unchanged.error';
import { UserNotFoundError } from '../../../domain/errors/user-not-found.error';

type AuthError =
  | InvalidCredentialsError
  | InvalidRefreshTokenError
  | UserNotFoundError
  | InvalidPasswordResetTokenError
  | PasswordUnchangedError;

const ERRORS = new Map()

ERRORS.set(InvalidCredentialsError, HttpStatus.UNAUTHORIZED);
ERRORS.set(InvalidRefreshTokenError, HttpStatus.UNAUTHORIZED);
ERRORS.set(UserNotFoundError, HttpStatus.UNAUTHORIZED);
ERRORS.set(InvalidPasswordResetTokenError, HttpStatus.BAD_REQUEST);
ERRORS.set(PasswordUnchangedError, HttpStatus.BAD_REQUEST);

@Catch(...ERRORS.keys())
export class AuthExceptionFilter implements ExceptionFilter {
  catch(error: AuthError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = this.status(error);

    response.status(status).json({
      statusCode: status,
      message: error.message,
    });
  }

  private status(error: AuthError): HttpStatus {
    if (!ERRORS.has(error.constructor)) {
      throw new Error(`No HTTP status for ${error.name}`);
    }

    return ERRORS.get(error.constructor);
  }
}
