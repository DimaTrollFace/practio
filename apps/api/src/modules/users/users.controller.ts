import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Permission } from '@practio/permissions';
import { RequirePermissions } from '../../shared/require-permissions';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { UsersPageResponseDto } from './dto/users-page.response.dto';
import { UsersService } from './users.service';

// Protected by the global access token guard.
@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(Permission.EmployeesRead)
  @ApiOkResponse({
    type: UsersPageResponseDto,
    description: 'One page of users matching the search.',
  })
  @ApiBadRequestResponse({ description: 'Invalid query parameters.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:read.' })
  list(@Query() query: ListUsersQueryDto): Promise<UsersPageResponseDto> {
    return this.usersService.list({
      search: query.search || undefined,
      limit: query.limit,
      offset: query.offset,
      orderBy: query.orderBy,
      order: query.order,
      role: query.role,
    });
  }
}
