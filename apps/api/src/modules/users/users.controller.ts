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
  @ApiConflictResponse({ description: 'The email is already taken.' })
  create(@Body() body: CreateUserRequestDto): Promise<UserListItemResponseDto> {
    return this.usersService.create({
      email: body.email,
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role,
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
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  @ApiConflictResponse({ description: 'The email is already taken.' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateUserRequestDto,
  ): Promise<UserListItemResponseDto> {
    return this.usersService.update(id, {
      email: body.email,
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role,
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
    description:
      'The caller cannot delete themselves, or the user has appointments.',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: RequestUser,
  ): Promise<void> {
    return this.usersService.remove({ id, actorId: actor.userId });
  }
}
