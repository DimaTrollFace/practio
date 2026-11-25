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
import { Public } from '../../shared/public.decorator';
import { RequirePermissions } from '../../shared/require-permissions';
import { ClinicSettingsService } from './clinic-settings.service';
import { ClinicSettingsResponseDto } from './dto/clinic-settings.response.dto';
import { UpdateClinicSettingsRequestDto } from './dto/update-clinic-settings.request.dto';

// Reading is public: the title and description are page metadata, shown even
// on the login page, and nothing here is sensitive. Changing the settings
// needs an access token and settings:manage.
@ApiTags('clinic-settings')
@Controller('clinic-settings')
export class ClinicSettingsController {
  constructor(private readonly clinicSettingsService: ClinicSettingsService) {}

  @Get()
  @Public()
  @ApiOkResponse({
    type: ClinicSettingsResponseDto,
    description: 'The clinic settings.',
  })
  get(): Promise<ClinicSettingsResponseDto> {
    return this.clinicSettingsService.get();
  }

  @Patch()
  @ApiBearerAuth()
  @RequirePermissions(Permission.SettingsManage)
  @ApiOkResponse({
    type: ClinicSettingsResponseDto,
    description: 'The clinic settings after the change.',
  })
  @ApiBadRequestResponse({
    description:
      'Invalid body, or calendarEndTime is not after calendarStartTime.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks settings:manage.' })
  update(
    @Body() body: UpdateClinicSettingsRequestDto,
  ): Promise<ClinicSettingsResponseDto> {
    return this.clinicSettingsService.update({
      timeZone: body.timeZone,
      title: body.title,
      description: body.description,
      calendarStartTime: body.calendarStartTime,
      calendarEndTime: body.calendarEndTime,
      calendarStepMinutes: body.calendarStepMinutes,
    });
  }
}
