import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { AppointmentErrorCode } from '../../../domain/errors/appointment-error-code';
import { AppointmentNotFoundError } from '../../../domain/errors/appointment-not-found.error';
import { EmployeeNotFoundError } from '../../../domain/errors/employee-not-found.error';
import { InvalidDateRangeError } from '../../../domain/errors/invalid-date-range.error';
import { InvalidTimeRangeError } from '../../../domain/errors/invalid-time-range.error';
import { PatientNotFoundError } from '../../../domain/errors/patient-not-found.error';

type AppointmentError =
  | InvalidTimeRangeError
  | InvalidDateRangeError
  | AppointmentNotFoundError
  | PatientNotFoundError
  | EmployeeNotFoundError;

// Keyed by code, so a new code without a status fails to compile. The patient
// and employee come in the body, so a missing one is a bad request, not 404.
const STATUS_BY_CODE: Record<AppointmentErrorCode, HttpStatus> = {
  INVALID_TIME_RANGE: HttpStatus.BAD_REQUEST,
  INVALID_DATE_RANGE: HttpStatus.BAD_REQUEST,
  APPOINTMENT_NOT_FOUND: HttpStatus.NOT_FOUND,
  PATIENT_NOT_FOUND: HttpStatus.BAD_REQUEST,
  EMPLOYEE_NOT_FOUND: HttpStatus.BAD_REQUEST,
};

@Catch(
  InvalidTimeRangeError,
  InvalidDateRangeError,
  AppointmentNotFoundError,
  PatientNotFoundError,
  EmployeeNotFoundError,
)
export class AppointmentExceptionFilter implements ExceptionFilter {
  catch(error: AppointmentError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = STATUS_BY_CODE[error.code];

    response.status(status).json({
      statusCode: status,
      code: error.code,
      message: error.message,
    });
  }
}
