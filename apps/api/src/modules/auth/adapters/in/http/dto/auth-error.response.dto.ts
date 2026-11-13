import { ApiProperty } from '@nestjs/swagger';
import {
  AUTH_ERROR_CODES,
  type AuthErrorCode,
} from '../../../../domain/errors/auth-error-code';

export class AuthErrorResponseDto {
  @ApiProperty()
  statusCode!: number;

  @ApiProperty({ enum: AUTH_ERROR_CODES, enumName: 'AuthErrorCode' })
  code!: AuthErrorCode;

  @ApiProperty()
  message!: string;
}
