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
  UseFilters,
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
import { parseTime } from '@practio/dates';
import { Permission } from '@practio/permissions';
import { RequirePermissions } from '../../../../../shared/require-permissions';
import { CreateWorkingSlotOverrideUseCase } from '../../../application/use-cases/create-working-slot-override.use-case';
import { DeleteWorkingSlotOverrideUseCase } from '../../../application/use-cases/delete-working-slot-override.use-case';
import { ListWorkingSlotOverridesUseCase } from '../../../application/use-cases/list-working-slot-overrides.use-case';
import { UpdateWorkingSlotOverrideUseCase } from '../../../application/use-cases/update-working-slot-override.use-case';
import { CreateWorkingSlotOverrideRequestDto } from './dto/create-working-slot-override.request.dto';
import { ListWorkingSlotOverridesQueryDto } from './dto/list-working-slot-overrides.query.dto';
import { UpdateWorkingSlotOverrideRequestDto } from './dto/update-working-slot-override.request.dto';
import { WorkingSlotOverrideResponseDto } from './dto/working-slot-override.response.dto';
import { ScheduleExceptionFilter } from './schedule-exception.filter';

// Protected by the global access token guard.
@ApiTags('working-slot-overrides')
@ApiBearerAuth()
@UseFilters(ScheduleExceptionFilter)
@Controller('users/:userId')
export class WorkingSlotOverridesController {
  constructor(
    private readonly listOverrides: ListWorkingSlotOverridesUseCase,
    private readonly createOverride: CreateWorkingSlotOverrideUseCase,
    private readonly updateOverride: UpdateWorkingSlotOverrideUseCase,
    private readonly deleteOverride: DeleteWorkingSlotOverrideUseCase,
  ) {}

  @Get('working-slot-overrides')
  @RequirePermissions(Permission.EmployeesRead)
  @ApiOkResponse({
    type: [WorkingSlotOverrideResponseDto],
    description: 'The overrides dated from–to, by date and start.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid id or dates, or from is after to.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:read.' })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  async list(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: ListWorkingSlotOverridesQueryDto,
  ): Promise<WorkingSlotOverrideResponseDto[]> {
    const overrides = await this.listOverrides.execute({
      employeeId: userId,
      from: query.from,
      to: query.to,
    });

    return overrides.map(WorkingSlotOverrideResponseDto.from);
  }

  @Post('working-slot-overrides')
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiCreatedResponse({
    type: WorkingSlotOverrideResponseDto,
    description: 'The created override.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid id or body, or start is not before end.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  @ApiConflictResponse({
    description: 'Overlaps another override on the same date.',
  })
  async create(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() body: CreateWorkingSlotOverrideRequestDto,
  ): Promise<WorkingSlotOverrideResponseDto> {
    const override = await this.createOverride.execute({
      employeeId: userId,
      date: body.date,
      start: parseTime(body.startTime),
      end: parseTime(body.endTime),
    });

    return WorkingSlotOverrideResponseDto.from(override);
  }

  @Patch('working-slot-overrides/:overrideId')
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiOkResponse({
    type: WorkingSlotOverrideResponseDto,
    description: 'The override after the change.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid ids or body, or start is not before end.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({
    description: 'The user has no override with this id.',
  })
  @ApiConflictResponse({
    description: 'Overlaps another override on the same date.',
  })
  async update(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('overrideId', ParseUUIDPipe) overrideId: string,
    @Body() body: UpdateWorkingSlotOverrideRequestDto,
  ): Promise<WorkingSlotOverrideResponseDto> {
    const override = await this.updateOverride.execute({
      employeeId: userId,
      overrideId,
      date: body.date,
      start:
        body.startTime === undefined ? undefined : parseTime(body.startTime),
      end: body.endTime === undefined ? undefined : parseTime(body.endTime),
    });

    return WorkingSlotOverrideResponseDto.from(override);
  }

  @Delete('working-slot-overrides/:overrideId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiNoContentResponse({ description: 'The override was deleted.' })
  @ApiBadRequestResponse({ description: 'An id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({
    description: 'The user has no override with this id.',
  })
  remove(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('overrideId', ParseUUIDPipe) overrideId: string,
  ): Promise<void> {
    return this.deleteOverride.execute({ employeeId: userId, overrideId });
  }
}
