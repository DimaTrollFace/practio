import { Body, Controller, Get, Patch } from '@nestjs/common';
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
import { ClinicSettingsService } from './clinic-settings.service';
import { ClinicSettingsResponseDto } from './dto/clinic-settings.response.dto';
import { UpdateClinicSettingsRequestDto } from './dto/update-clinic-settings.request.dto';

// Protected by the global access token guard. Every signed-in user may read
// the settings: the whole app needs them, e.g. the time zone.
@ApiTags('clinic-settings')
@ApiBearerAuth()
@Controller('clinic-settings')
export class ClinicSettingsController {
  constructor(private readonly clinicSettingsService: ClinicSettingsService) {}

  @Get()
  @ApiOkResponse({
    type: ClinicSettingsResponseDto,
    description: 'The clinic settings.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  get(): Promise<ClinicSettingsResponseDto> {
    return this.clinicSettingsService.get();
  }

  @Patch()
  @RequirePermissions(Permission.SettingsManage)
  @ApiOkResponse({
    type: ClinicSettingsResponseDto,
    description: 'The clinic settings after the change.',
  })
  @ApiBadRequestResponse({ description: 'Invalid body.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks settings:manage.' })
  update(
    @Body() body: UpdateClinicSettingsRequestDto,
  ): Promise<ClinicSettingsResponseDto> {
    return this.clinicSettingsService.update({
      timeZone: body.timeZone,
      title: body.title,
      description: body.description,
    });
  }
}
