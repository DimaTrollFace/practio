import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { EmployeeNotFoundError } from '../../../domain/errors/employee-not-found.error';
import { InvalidDateRangeError } from '../../../domain/errors/invalid-date-range.error';
import { InvalidTimeRangeError } from '../../../domain/errors/invalid-time-range.error';
import { OverlappingWorkingSlotError } from '../../../domain/errors/overlapping-working-slot.error';
import { ScheduleErrorCode } from '../../../domain/errors/schedule-error-code';
import { WorkingSlotNotFoundError } from '../../../domain/errors/working-slot-not-found.error';
import { WorkingSlotOverrideNotFoundError } from '../../../domain/errors/working-slot-override-not-found.error';

type ScheduleError =
  | InvalidTimeRangeError
  | InvalidDateRangeError
  | OverlappingWorkingSlotError
  | WorkingSlotNotFoundError
  | WorkingSlotOverrideNotFoundError
  | EmployeeNotFoundError;

// Keyed by code, so a new code without a status fails to compile.
const STATUS_BY_CODE: Record<ScheduleErrorCode, HttpStatus> = {
  INVALID_TIME_RANGE: HttpStatus.BAD_REQUEST,
  INVALID_DATE_RANGE: HttpStatus.BAD_REQUEST,
  OVERLAPPING_WORKING_SLOT: HttpStatus.CONFLICT,
  WORKING_SLOT_NOT_FOUND: HttpStatus.NOT_FOUND,
  WORKING_SLOT_OVERRIDE_NOT_FOUND: HttpStatus.NOT_FOUND,
  EMPLOYEE_NOT_FOUND: HttpStatus.NOT_FOUND,
};

@Catch(
  InvalidTimeRangeError,
  InvalidDateRangeError,
  OverlappingWorkingSlotError,
  WorkingSlotNotFoundError,
  WorkingSlotOverrideNotFoundError,
  EmployeeNotFoundError,
)
export class ScheduleExceptionFilter implements ExceptionFilter {
  catch(error: ScheduleError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = STATUS_BY_CODE[error.code];

    response.status(status).json({
      statusCode: status,
      code: error.code,
      message: error.message,
    });
  }
}
