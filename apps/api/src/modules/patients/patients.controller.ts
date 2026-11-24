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
import { RequirePermissions } from '../../shared/require-permissions';
import { CreatePatientRequestDto } from './dto/create-patient.request.dto';
import { ListPatientsQueryDto } from './dto/list-patients.query.dto';
import { PatientSourceResponseDto } from './dto/patient-source.response.dto';
import { PatientsByIdsQueryDto } from './dto/patients-by-ids.query.dto';
import {
  PatientResponseDto,
  PatientsPageResponseDto,
} from './dto/patients-page.response.dto';
import { SearchPatientsSourceQueryDto } from './dto/search-patients-source.query.dto';
import { UpdatePatientRequestDto } from './dto/update-patient.request.dto';
import { PatientsService } from './patients.service';

// Protected by the global access token guard.
@ApiTags('patients')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  @RequirePermissions(Permission.PatientsRead)
  @ApiOkResponse({
    type: PatientsPageResponseDto,
    description: 'One page of patients matching the search.',
  })
  @ApiBadRequestResponse({ description: 'Invalid query parameters.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:read.' })
  list(@Query() query: ListPatientsQueryDto): Promise<PatientsPageResponseDto> {
    return this.patientsService.list({
      search: query.search || undefined,
      genderId: query.genderId,
      limit: query.limit,
      offset: query.offset,
      orderBy: query.orderBy,
      order: query.order,
    });
  }

  // The source routes come before `:id`, whose UUID pipe would refuse them.
  @Get('source')
  @RequirePermissions(Permission.PatientsRead)
  @ApiOkResponse({
    type: [PatientSourceResponseDto],
    description: 'The first patients matching the search, by name.',
  })
  @ApiBadRequestResponse({ description: 'Invalid query parameters.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:read.' })
  searchSource(
    @Query() query: SearchPatientsSourceQueryDto,
  ): Promise<PatientSourceResponseDto[]> {
    return this.patientsService.searchSource({
      search: query.search || undefined,
      limit: query.limit,
    });
  }

  @Get('source/by-ids')
  @RequirePermissions(Permission.PatientsRead)
  @ApiOkResponse({
    type: [PatientSourceResponseDto],
    description: 'The patients that exist among the ids, in no order.',
  })
  @ApiBadRequestResponse({
    description: 'No ids, too many, or one is not a UUID.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:read.' })
  sourceByIds(
    @Query() query: PatientsByIdsQueryDto,
  ): Promise<PatientSourceResponseDto[]> {
    return this.patientsService.findSourceByIds(query.ids);
  }

  @Post()
  @RequirePermissions(Permission.PatientsWrite)
  @ApiCreatedResponse({ type: PatientResponseDto, description: 'The patient.' })
  @ApiBadRequestResponse({
    description:
      'Invalid body, unknown gender (code `patient-gender-not-found`) or future date of birth (code `patient-date-of-birth-future`).',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:write.' })
  create(@Body() body: CreatePatientRequestDto): Promise<PatientResponseDto> {
    return this.patientsService.create({
      firstName: body.firstName,
      lastName: body.lastName,
      middleName: body.middleName,
      dateOfBirth: body.dateOfBirth,
      genderId: body.genderId,
      phone: body.phone,
      email: body.email,
      address: body.address,
      notes: body.notes,
    });
  }

  @Get(':id')
  @RequirePermissions(Permission.PatientsRead)
  @ApiOkResponse({ type: PatientResponseDto, description: 'The patient.' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:read.' })
  @ApiNotFoundResponse({ description: 'No patient has this id.' })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<PatientResponseDto> {
    return this.patientsService.get(id);
  }

  @Patch(':id')
  @RequirePermissions(Permission.PatientsWrite)
  @ApiOkResponse({
    type: PatientResponseDto,
    description: 'The patient after the change.',
  })
  @ApiBadRequestResponse({
    description:
      'Invalid id or body, unknown gender (code `patient-gender-not-found`) or future date of birth (code `patient-date-of-birth-future`).',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:write.' })
  @ApiNotFoundResponse({ description: 'No patient has this id.' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdatePatientRequestDto,
  ): Promise<PatientResponseDto> {
    return this.patientsService.update(id, {
      firstName: body.firstName,
      lastName: body.lastName,
      middleName: body.middleName,
      dateOfBirth: body.dateOfBirth,
      genderId: body.genderId,
      phone: body.phone,
      email: body.email,
      address: body.address,
      notes: body.notes,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(Permission.PatientsWrite)
  @ApiNoContentResponse({ description: 'The patient was deleted.' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:write.' })
  @ApiNotFoundResponse({ description: 'No patient has this id.' })
  @ApiConflictResponse({ description: 'The patient has appointments.' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.patientsService.remove(id);
  }
}
