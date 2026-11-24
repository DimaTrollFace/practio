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
  ApiConflictResponse,
  ApiBearerAuth,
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
import { CreateAppointmentUseCase } from '../../../application/use-cases/create-appointment.use-case';
import { DeleteAppointmentUseCase } from '../../../application/use-cases/delete-appointment.use-case';
import { GetAppointmentUseCase } from '../../../application/use-cases/get-appointment.use-case';
import { ListAppointmentsUseCase } from '../../../application/use-cases/list-appointments.use-case';
import { UpdateAppointmentUseCase } from '../../../application/use-cases/update-appointment.use-case';
import { AppointmentExceptionFilter } from './appointment-exception.filter';
import { AppointmentResponseDto } from './dto/appointment.response.dto';
import { CreateAppointmentRequestDto } from './dto/create-appointment.request.dto';
import { ListAppointmentsQueryDto } from './dto/list-appointments.query.dto';
import { UpdateAppointmentRequestDto } from './dto/update-appointment.request.dto';

const toMinutes = (time: string | undefined) =>
  time === undefined ? undefined : parseTime(time);

const BOOKING_CONFLICT =
  "EMPLOYEE_BUSY or PATIENT_BUSY: another appointment of the employee or the patient overlaps it. OUTSIDE_WORKING_HOURS: it is outside the employee's working hours. Cancelled and no-show appointments are not checked.";

// Protected by the global access token guard.
@ApiTags('appointments')
@ApiBearerAuth()
@UseFilters(AppointmentExceptionFilter)
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly listAppointments: ListAppointmentsUseCase,
    private readonly getAppointment: GetAppointmentUseCase,
    private readonly createAppointment: CreateAppointmentUseCase,
    private readonly updateAppointment: UpdateAppointmentUseCase,
    private readonly deleteAppointment: DeleteAppointmentUseCase,
  ) {}

  @Get()
  @RequirePermissions(Permission.CalendarRead)
  @ApiOkResponse({
    type: [AppointmentResponseDto],
    description:
      'Every appointment dated from–to, by date and start. Not filtered or paged: the calendar filters on the client.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid dates, from is after to, or the period is too long.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks calendar:read.' })
  async list(
    @Query() query: ListAppointmentsQueryDto,
  ): Promise<AppointmentResponseDto[]> {
    const views = await this.listAppointments.execute({
      from: query.from,
      to: query.to,
    });

    return views.map(AppointmentResponseDto.from);
  }

  @Get(':id')
  @RequirePermissions(Permission.CalendarRead)
  @ApiOkResponse({ type: AppointmentResponseDto })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks calendar:read.' })
  @ApiNotFoundResponse({ description: 'No appointment has this id.' })
  async get(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AppointmentResponseDto> {
    return AppointmentResponseDto.from(await this.getAppointment.execute(id));
  }

  @Post()
  @RequirePermissions(Permission.CalendarWrite)
  @ApiCreatedResponse({
    type: AppointmentResponseDto,
    description: 'The created appointment.',
  })
  @ApiBadRequestResponse({
    description:
      'Invalid body, start is not before end, or no patient or user has the id given.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks calendar:write.' })
  @ApiConflictResponse({ description: BOOKING_CONFLICT })
  async create(
    @Body() body: CreateAppointmentRequestDto,
  ): Promise<AppointmentResponseDto> {
    const view = await this.createAppointment.execute({
      patientId: body.patientId,
      employeeId: body.employeeId,
      date: body.date,
      start: parseTime(body.startTime),
      end: parseTime(body.endTime),
      status: body.status,
      reason: body.reason,
      notes: body.notes,
      cancellationReason: body.cancellationReason,
    });

    return AppointmentResponseDto.from(view);
  }

  @Patch(':id')
  @RequirePermissions(Permission.CalendarWrite)
  @ApiOkResponse({
    type: AppointmentResponseDto,
    description: 'The appointment after the change.',
  })
  @ApiBadRequestResponse({
    description:
      'Invalid id or body, start is not before end, or no patient or user has the id given.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks calendar:write.' })
  @ApiNotFoundResponse({ description: 'No appointment has this id.' })
  @ApiConflictResponse({ description: BOOKING_CONFLICT })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateAppointmentRequestDto,
  ): Promise<AppointmentResponseDto> {
    const view = await this.updateAppointment.execute({
      id,
      patientId: body.patientId,
      employeeId: body.employeeId,
      date: body.date,
      start: toMinutes(body.startTime),
      end: toMinutes(body.endTime),
      status: body.status,
      reason: body.reason,
      notes: body.notes,
      cancellationReason: body.cancellationReason,
    });

    return AppointmentResponseDto.from(view);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(Permission.CalendarWrite)
  @ApiNoContentResponse({ description: 'The appointment was deleted.' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks calendar:write.' })
  @ApiNotFoundResponse({ description: 'No appointment has this id.' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.deleteAppointment.execute(id);
  }
}
