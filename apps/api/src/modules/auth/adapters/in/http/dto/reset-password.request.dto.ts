import { ApiProperty } from '@nestjs/swagger';
import { IsByteLength, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ResetPasswordRequestDto {
  @ApiProperty({ example: 'reset-token' })
  @IsString()
  @IsNotEmpty()
  token!: string;

  @ApiProperty({
    example: 'new-password',
    minLength: 8,
    maxLength: 72,
    description: 'At most 72 bytes in UTF-8.',
  })
  @IsString()
  @MinLength(8)
  // bcrypt reads only the first 72 bytes; anything after would be ignored
  // silently. Bytes, not characters: "é" takes two.
  @IsByteLength(0, 72)
  password!: string;
}
