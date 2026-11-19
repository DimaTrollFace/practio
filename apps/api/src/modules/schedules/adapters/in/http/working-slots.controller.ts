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
import { CreateWorkingSlotUseCase } from '../../../application/use-cases/create-working-slot.use-case';
import { DeleteWorkingSlotUseCase } from '../../../application/use-cases/delete-working-slot.use-case';
import { ListWorkingSlotsUseCase } from '../../../application/use-cases/list-working-slots.use-case';
import { UpdateWorkingSlotUseCase } from '../../../application/use-cases/update-working-slot.use-case';
import { CreateWorkingSlotRequestDto } from './dto/create-working-slot.request.dto';
import { UpdateWorkingSlotRequestDto } from './dto/update-working-slot.request.dto';
import { WorkingSlotResponseDto } from './dto/working-slot.response.dto';
import { ScheduleExceptionFilter } from './schedule-exception.filter';

// Protected by the global access token guard.
@ApiTags('working-slots')
@ApiBearerAuth()
@UseFilters(ScheduleExceptionFilter)
@Controller('users/:userId')
export class WorkingSlotsController {
  constructor(
    private readonly listSlots: ListWorkingSlotsUseCase,
    private readonly createSlot: CreateWorkingSlotUseCase,
    private readonly updateSlot: UpdateWorkingSlotUseCase,
    private readonly deleteSlot: DeleteWorkingSlotUseCase,
  ) {}

  @Get('working-slots')
  @RequirePermissions(Permission.EmployeesRead)
  @ApiOkResponse({
    type: [WorkingSlotResponseDto],
    description: 'The weekly slots, by day of week and start.',
  })
  @ApiBadRequestResponse({ description: 'The user id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:read.' })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  async list(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<WorkingSlotResponseDto[]> {
    const slots = await this.listSlots.execute(userId);

    return slots.map(WorkingSlotResponseDto.from);
  }

  @Post('working-slots')
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiCreatedResponse({
    type: WorkingSlotResponseDto,
    description: 'The created slot.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid id or body, or start is not before end.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({ description: 'No user has this id.' })
  @ApiConflictResponse({
    description: 'Overlaps another slot on the same day.',
  })
  async create(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() body: CreateWorkingSlotRequestDto,
  ): Promise<WorkingSlotResponseDto> {
    const slot = await this.createSlot.execute({
      employeeId: userId,
      dayOfWeek: body.dayOfWeek,
      start: parseTime(body.startTime),
      end: parseTime(body.endTime),
    });

    return WorkingSlotResponseDto.from(slot);
  }

  @Patch('working-slots/:slotId')
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiOkResponse({
    type: WorkingSlotResponseDto,
    description: 'The slot after the change.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid ids or body, or start is not before end.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({ description: 'The user has no slot with this id.' })
  @ApiConflictResponse({
    description: 'Overlaps another slot on the same day.',
  })
  async update(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('slotId', ParseUUIDPipe) slotId: string,
    @Body() body: UpdateWorkingSlotRequestDto,
  ): Promise<WorkingSlotResponseDto> {
    const slot = await this.updateSlot.execute({
      employeeId: userId,
      slotId,
      dayOfWeek: body.dayOfWeek,
      start:
        body.startTime === undefined ? undefined : parseTime(body.startTime),
      end: body.endTime === undefined ? undefined : parseTime(body.endTime),
    });

    return WorkingSlotResponseDto.from(slot);
  }

  @Delete('working-slots/:slotId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(Permission.EmployeesWrite)
  @ApiNoContentResponse({ description: 'The slot was deleted.' })
  @ApiBadRequestResponse({ description: 'An id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks employees:write.' })
  @ApiNotFoundResponse({ description: 'The user has no slot with this id.' })
  remove(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('slotId', ParseUUIDPipe) slotId: string,
  ): Promise<void> {
    return this.deleteSlot.execute({ employeeId: userId, slotId });
  }
}
