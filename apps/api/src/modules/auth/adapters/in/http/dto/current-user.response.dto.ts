import { ApiProperty } from '@nestjs/swagger';

export class CurrentUserResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  firstName!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  lastName!: string;
}
