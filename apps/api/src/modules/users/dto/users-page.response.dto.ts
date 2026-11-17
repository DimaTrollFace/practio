import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@practio/permissions';

export class UserListItemResponseDto {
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

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

export class UsersPageResponseDto {
  @ApiProperty({ type: [UserListItemResponseDto] })
  items!: UserListItemResponseDto[];

  @ApiProperty({ description: 'All users matching the search.' })
  total!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  offset!: number;
}
