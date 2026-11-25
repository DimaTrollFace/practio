import { ApiProperty } from '@nestjs/swagger';
import { IsByteLength, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ChangePasswordRequestDto {
  @ApiProperty({ example: 'current-password' })
  @IsString()
  @IsNotEmpty()
  // No minimum, so an older password is still accepted. Every stored one fits
  // in bcrypt's 72 bytes, so anything longer cannot match.
  @IsByteLength(0, 72)
  currentPassword!: string;

  @ApiProperty({
    example: 'new-password',
    minLength: 8,
    maxLength: 72,
    description: 'At most 72 bytes in UTF-8.',
  })
  @IsString()
  @MinLength(8)
  // The same rules as reset-password: bcrypt reads only the first 72 bytes.
  @IsByteLength(0, 72)
  newPassword!: string;
}
