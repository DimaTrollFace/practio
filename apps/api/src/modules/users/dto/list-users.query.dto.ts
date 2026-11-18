import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Role, ROLES } from '@practio/permissions';
import { SORT_ORDERS, type SortOrder } from '../../../shared/sort-order';
import { USER_SORT_FIELDS, type UserSortField } from '../user';

export const DEFAULT_USERS_LIMIT = 20;
export const MAX_USERS_LIMIT = 100;

export class ListUsersQueryDto {
  @ApiPropertyOptional({
    description: 'Matches first name, last name, full name or email.',
    maxLength: 100,
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: MAX_USERS_LIMIT,
    default: DEFAULT_USERS_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_USERS_LIMIT)
  limit: number = DEFAULT_USERS_LIMIT;

  // Swagger reads `Object` from an unannotated `= 0`, so name the type.
  @ApiPropertyOptional({ type: Number, minimum: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @ApiPropertyOptional({
    enum: USER_SORT_FIELDS,
    enumName: 'UserSortField',
    default: 'name',
  })
  @IsOptional()
  @IsIn(USER_SORT_FIELDS)
  orderBy: UserSortField = 'name';

  @ApiPropertyOptional({
    enum: SORT_ORDERS,
    enumName: 'SortOrder',
    default: 'asc',
  })
  @IsOptional()
  @IsIn(SORT_ORDERS)
  order: SortOrder = 'asc';

  @ApiPropertyOptional({ enum: Role, enumName: 'Role' })
  @IsOptional()
  @IsIn(ROLES)
  role?: Role;
}
