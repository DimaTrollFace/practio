import { ApiProperty } from '@nestjs/swagger';
import { USER_ERROR_CODES, UserErrorCode } from '../user';

// The body of a 409 from the users endpoints.
export class UserErrorResponseDto {
  @ApiProperty()
  statusCode!: number;

  @ApiProperty({ enum: USER_ERROR_CODES, enumName: 'UserErrorCode' })
  code!: UserErrorCode;

  @ApiProperty()
  message!: string;
}
