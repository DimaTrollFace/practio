import { ApiProperty } from '@nestjs/swagger';

export const FORGOT_PASSWORD_RESPONSE_MESSAGE =
  'If an account exists, we sent a reset link.';

export class ForgotPasswordResponseDto {
  @ApiProperty({ example: FORGOT_PASSWORD_RESPONSE_MESSAGE })
  message!: string;
}
