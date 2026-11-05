import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { UserNotFoundError } from '../../../domain/errors/user-not-found.error';

@Catch(InvalidCredentialsError, InvalidRefreshTokenError, UserNotFoundError)
export class AuthExceptionFilter implements ExceptionFilter {
  catch(
    error: InvalidCredentialsError | InvalidRefreshTokenError | UserNotFoundError,
    host: ArgumentsHost,
  ) {
    const response = host.switchToHttp().getResponse<Response>();

    response.status(HttpStatus.UNAUTHORIZED).json({
      statusCode: HttpStatus.UNAUTHORIZED,
      message: error.message,
    });
  }
}
