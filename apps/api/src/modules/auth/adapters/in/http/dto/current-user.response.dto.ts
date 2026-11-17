import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@practio/permissions';

export class CurrentUserResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  firstName!: string;

  @ApiProperty({ description: 'Empty when not set.' })
  lastName!: string;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role!: Role;
}
