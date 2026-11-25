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
import { GetReportOverviewUseCase } from '../../../application/use-cases/get-report-overview.use-case';
import { ReportOverviewQueryDto } from './dto/report-overview.query.dto';
import { ReportOverviewResponseDto } from './dto/report-overview.response.dto';
import { ReportingExceptionFilter } from './reporting-exception.filter';

// Protected by the global access token guard. Clinic-wide numbers: every
// role that reads the calendar may see them.
@ApiTags('reports')
@ApiBearerAuth()
@UseFilters(ReportingExceptionFilter)
@Controller('reports')
export class ReportsController {
  constructor(private readonly getOverview: GetReportOverviewUseCase) {}

  @Get('overview')
  @RequirePermissions(Permission.CalendarRead)
  @ApiOkResponse({
    type: ReportOverviewResponseDto,
    description:
      'KPIs for from–to compared with the period before it, and the series the dashboard charts.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid dates, from after to, or a period over a year.',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
  @ApiForbiddenResponse({ description: 'The role lacks calendar:read.' })
  async overview(
    @Query() query: ReportOverviewQueryDto,
  ): Promise<ReportOverviewResponseDto> {
    const overview = await this.getOverview.execute({
      from: query.from,
      to: query.to,
    });

    return ReportOverviewResponseDto.from(overview);
  }
}
