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

const STATUS_BY_ERROR = {
  InvalidCredentialsError: HttpStatus.UNAUTHORIZED,
  InvalidRefreshTokenError: HttpStatus.UNAUTHORIZED,
  UserNotFoundError: HttpStatus.UNAUTHORIZED,
  InvalidPasswordResetTokenError: HttpStatus.BAD_REQUEST,
  PasswordUnchangedError: HttpStatus.BAD_REQUEST,
};

@Catch(
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  UserNotFoundError,
  InvalidPasswordResetTokenError,
  PasswordUnchangedError,
)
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
    if (!Object.hasOwn(STATUS_BY_ERROR, error.name)) {
      throw new Error(`No HTTP status for ${error.name}`);
    }

    return STATUS_BY_ERROR[error.name as keyof typeof STATUS_BY_ERROR];
  }
}
