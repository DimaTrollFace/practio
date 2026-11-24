import { Controller, Get, Query, UseFilters } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Permission } from '@practio/permissions';
import { RequirePermissions } from '../../../../../shared/require-permissions';
import { ListEmployeeSchedulesUseCase } from '../../../application/use-cases/list-employee-schedules.use-case';
import { EmployeeScheduleResponseDto } from './dto/employee-schedule.response.dto';
import { ListEmployeeSchedulesQueryDto } from './dto/list-employee-schedules.query.dto';
import { ScheduleExceptionFilter } from './schedule-exception.filter';

// Protected by the global access token guard.
@ApiTags('employee-schedules')
@ApiBearerAuth()
@UseFilters(ScheduleExceptionFilter)
@Controller('employee-schedules')
export class EmployeeSchedulesController {
  constructor(private readonly listSchedules: ListEmployeeSchedulesUseCase) {}

  @Get()
  @RequirePermissions(Permission.CalendarRead)
  @ApiOkResponse({
    type: [EmployeeScheduleResponseDto],
    description:
      "Every employee's working hours on each date from–to, overrides applied.",
  })
  @ApiBadRequestResponse({
    description: 'Invalid dates, from after to, or too long a period.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks calendar:read.' })
  async list(
    @Query() query: ListEmployeeSchedulesQueryDto,
  ): Promise<EmployeeScheduleResponseDto[]> {
    const schedules = await this.listSchedules.execute({
      from: query.from,
      to: query.to,
    });

    return schedules.map(EmployeeScheduleResponseDto.from);
  }
}
