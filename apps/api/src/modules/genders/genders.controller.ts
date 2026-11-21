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
import { CreateGenderRequestDto } from './dto/create-gender.request.dto';
import { GenderResponseDto } from './dto/gender.response.dto';
import { UpdateGenderRequestDto } from './dto/update-gender.request.dto';
import { GendersService } from './genders.service';

// Anyone who works with patients reads the list; changing it is a setting.
// Protected by the global access token guard.
@ApiTags('genders')
@ApiBearerAuth()
@Controller('genders')
export class GendersController {
  constructor(private readonly gendersService: GendersService) {}

  @Get()
  @RequirePermissions(Permission.PatientsRead)
  @ApiOkResponse({
    type: [GenderResponseDto],
    description: 'Every gender, sorted by title.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:read.' })
  list(): Promise<GenderResponseDto[]> {
    return this.gendersService.list();
  }

  @Post()
  @RequirePermissions(Permission.SettingsManage)
  @ApiCreatedResponse({ type: GenderResponseDto, description: 'The gender.' })
  @ApiBadRequestResponse({ description: 'Invalid body.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks settings:manage.' })
  @ApiConflictResponse({ description: 'The title is already taken.' })
  create(@Body() body: CreateGenderRequestDto): Promise<GenderResponseDto> {
    return this.gendersService.create({ title: body.title });
  }

  @Get(':id')
  @RequirePermissions(Permission.PatientsRead)
  @ApiOkResponse({ type: GenderResponseDto, description: 'The gender.' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks patients:read.' })
  @ApiNotFoundResponse({ description: 'No gender has this id.' })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<GenderResponseDto> {
    return this.gendersService.get(id);
  }

  @Patch(':id')
  @RequirePermissions(Permission.SettingsManage)
  @ApiOkResponse({
    type: GenderResponseDto,
    description: 'The gender after the change.',
  })
  @ApiBadRequestResponse({ description: 'Invalid id or body.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks settings:manage.' })
  @ApiNotFoundResponse({ description: 'No gender has this id.' })
  @ApiConflictResponse({ description: 'The title is already taken.' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateGenderRequestDto,
  ): Promise<GenderResponseDto> {
    return this.gendersService.update(id, { title: body.title });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(Permission.SettingsManage)
  @ApiNoContentResponse({ description: 'The gender was deleted.' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks settings:manage.' })
  @ApiNotFoundResponse({ description: 'No gender has this id.' })
  @ApiConflictResponse({ description: 'A patient has this gender.' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.gendersService.remove(id);
  }
}
