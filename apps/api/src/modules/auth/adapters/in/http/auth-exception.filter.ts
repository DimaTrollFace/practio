import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthErrorCode } from '../../../domain/errors/auth-error-code';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidCurrentPasswordError } from '../../../domain/errors/invalid-current-password.error';
import { InvalidPasswordResetTokenError } from '../../../domain/errors/invalid-password-reset-token.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { PasswordUnchangedError } from '../../../domain/errors/password-unchanged.error';
import { UserNotFoundError } from '../../../domain/errors/user-not-found.error';

type AuthError =
  | InvalidCredentialsError
  | InvalidRefreshTokenError
  | UserNotFoundError
  | InvalidPasswordResetTokenError
  | PasswordUnchangedError
  | InvalidCurrentPasswordError;

// Keyed by code, so a new code without a status fails to compile.
const STATUS_BY_CODE: Record<AuthErrorCode, HttpStatus> = {
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  INVALID_REFRESH_TOKEN: HttpStatus.UNAUTHORIZED,
  USER_NOT_FOUND: HttpStatus.UNAUTHORIZED,
  INVALID_PASSWORD_RESET_TOKEN: HttpStatus.BAD_REQUEST,
  PASSWORD_UNCHANGED: HttpStatus.BAD_REQUEST,
  INVALID_CURRENT_PASSWORD: HttpStatus.BAD_REQUEST,
};

@Catch(
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  UserNotFoundError,
  InvalidPasswordResetTokenError,
  PasswordUnchangedError,
  InvalidCurrentPasswordError,
)
export class AuthExceptionFilter implements ExceptionFilter {
  catch(error: AuthError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = STATUS_BY_CODE[error.code];

    response.status(status).json({
      statusCode: status,
      code: error.code,
      message: error.message,
    });
  }
}
