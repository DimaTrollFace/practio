import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { InvalidCredentialsError } from '../../../domain/errors/invalid-credentials.error';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';

@Catch(InvalidCredentialsError, InvalidRefreshTokenError)
export class AuthExceptionFilter implements ExceptionFilter {
  catch(
    error: InvalidCredentialsError | InvalidRefreshTokenError,
    host: ArgumentsHost,
  ) {
    const response = host.switchToHttp().getResponse<Response>();

    response.status(HttpStatus.UNAUTHORIZED).json({
      statusCode: HttpStatus.UNAUTHORIZED,
      message: error.message,
    });
  }
}
