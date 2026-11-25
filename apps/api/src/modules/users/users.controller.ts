import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Permission } from '@practio/permissions';
import { CurrentUser, type RequestUser } from '../../shared/current-user';
import { RequirePermissions } from '../../shared/require-permissions';
import { CreateUserRequestDto } from './dto/create-user.request.dto';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import {
  UserListItemResponseDto,
  UsersPageResponseDto,
} from './dto/users-page.response.dto';
import { UpdateUserRequestDto } from './dto/update-user.request.dto';
import { UserErrorResponseDto } from './dto/user-error.response.dto';
import type { UserChanges } from './user';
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

  @Post()
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiCreatedResponse({
    type: UserListItemResponseDto,
    description: 'The created user. The password is unknown until reset.',
  })
  @ApiBadRequestResponse({ description: 'Invalid body.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiConflictResponse({
    type: UserErrorResponseDto,
    description: 'The email is already taken (`user-email-taken`).',
  })
  create(@Body() body: CreateUserRequestDto): Promise<UserListItemResponseDto> {
    return this.usersService.create({
      email: body.email,
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role,
    });
  }

  // Any signed-in user may change their own name and email. Changing the role
  // still needs permissions:write. Declared before ':id', which would
  // otherwise take "me" as an id.
  @Patch('me')
  @ApiOkResponse({
    type: UserListItemResponseDto,
    description: 'The caller after the change.',
  })
  @ApiBadRequestResponse({ description: 'Invalid body.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({
    description: 'The role changes, and the caller lacks permissions:write.',
  })
  @ApiNotFoundResponse({ description: 'The account no longer exists.' })
  @ApiConflictResponse({
    type: UserErrorResponseDto,
    description:
      'The email is already taken (`user-email-taken`), or the change would leave no admin (`user-last-admin`).',
  })
  updateMe(
    @Body() body: UpdateUserRequestDto,
    @CurrentUser() actor: RequestUser,
  ): Promise<UserListItemResponseDto> {
    return this.usersService.update({
      id: actor.userId,
      changes: toUserChanges(body),
      actorId: actor.userId,
    });
  }

  @Get(':id')
  @RequirePermissions(Permission.EmployeesRead)
  @ApiOkResponse({ type: UserListItemResponseDto, description: 'The user.' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:read.' })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  get(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserListItemResponseDto> {
    return this.usersService.getSummary(id);
  }

  @Patch(':id')
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiOkResponse({
    type: UserListItemResponseDto,
    description: 'The user after the change.',
  })
  @ApiBadRequestResponse({ description: 'Invalid id or body.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({
    description:
      'The role lacks employees:write, or the role changes and it lacks permissions:write.',
  })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  @ApiConflictResponse({
    type: UserErrorResponseDto,
    description:
      'The email is already taken (`user-email-taken`), or the change would leave no admin (`user-last-admin`).',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateUserRequestDto,
    @CurrentUser() actor: RequestUser,
  ): Promise<UserListItemResponseDto> {
    return this.usersService.update({
      id,
      changes: toUserChanges(body),
      actorId: actor.userId,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiNoContentResponse({ description: 'The user was deleted.' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  @ApiConflictResponse({
    type: UserErrorResponseDto,
    description:
      'The caller cannot delete themselves (`user-self-delete`), or the user has appointments (`user-has-appointments`).',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: RequestUser,
  ): Promise<void> {
    return this.usersService.remove({ id, actorId: actor.userId });
  }
}

// Only the known fields, so nothing else in the body reaches the service.
function toUserChanges(body: UpdateUserRequestDto): UserChanges {
  return {
    email: body.email,
    firstName: body.firstName,
    lastName: body.lastName,
    role: body.role,
  };
}
