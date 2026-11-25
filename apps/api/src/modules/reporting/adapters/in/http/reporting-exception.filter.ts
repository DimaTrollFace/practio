import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { InvalidReportPeriodError } from '../../../domain/errors/invalid-report-period.error';
import { ReportingErrorCode } from '../../../domain/errors/reporting-error-code';

// Keyed by code, so a new code without a status fails to compile.
const STATUS_BY_CODE: Record<ReportingErrorCode, HttpStatus> = {
  INVALID_REPORT_PERIOD: HttpStatus.BAD_REQUEST,
};

@Catch(InvalidReportPeriodError)
export class ReportingExceptionFilter implements ExceptionFilter {
  catch(error: InvalidReportPeriodError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = STATUS_BY_CODE[error.code];

    response.status(status).json({
      statusCode: status,
      code: error.code,
      message: error.message,
    });
  }
}
