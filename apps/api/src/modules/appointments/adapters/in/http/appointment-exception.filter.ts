import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { AppointmentInPastError } from '../../../domain/errors/appointment-in-past.error';
import { AppointmentLockedError } from '../../../domain/errors/appointment-locked.error';
import { AppointmentErrorCode } from '../../../domain/errors/appointment-error-code';
import { AppointmentNotFoundError } from '../../../domain/errors/appointment-not-found.error';
import { EmployeeBusyError } from '../../../domain/errors/employee-busy.error';
import { EmployeeNotFoundError } from '../../../domain/errors/employee-not-found.error';
import { InvalidDateRangeError } from '../../../domain/errors/invalid-date-range.error';
import { InvalidTimeRangeError } from '../../../domain/errors/invalid-time-range.error';
import { OutsideWorkingHoursError } from '../../../domain/errors/outside-working-hours.error';
import { PatientBusyError } from '../../../domain/errors/patient-busy.error';
import { PatientNotFoundError } from '../../../domain/errors/patient-not-found.error';
import { AppointmentNotDeletableError } from '../../../domain/errors/appointment-not-deletable.error';
import { CancellationReasonRequiredError } from '../../../domain/errors/cancellation-reason-required.error';
import { InvalidDurationError } from '../../../domain/errors/invalid-duration.error';
import { OffTimeGridError } from '../../../domain/errors/off-time-grid.error';
import { StatusNotAllowedNowError } from '../../../domain/errors/status-not-allowed-now.error';
import { StatusNotCreatableError } from '../../../domain/errors/status-not-creatable.error';
import { StatusTransitionNotAllowedError } from '../../../domain/errors/status-transition-not-allowed.error';
import { TooFarAheadError } from '../../../domain/errors/too-far-ahead.error';

type AppointmentError =
  | InvalidTimeRangeError
  | InvalidDateRangeError
  | AppointmentNotFoundError
  | PatientNotFoundError
  | EmployeeNotFoundError
  | EmployeeBusyError
  | PatientBusyError
  | OutsideWorkingHoursError
  | AppointmentInPastError
  | AppointmentLockedError
  | AppointmentNotDeletableError
  | CancellationReasonRequiredError
  | InvalidDurationError
  | OffTimeGridError
  | StatusNotAllowedNowError
  | StatusNotCreatableError
  | StatusTransitionNotAllowedError
  | TooFarAheadError;

// Keyed by code, so a new code without a status fails to compile. The patient
// and employee come in the body, so a missing one is a bad request, not 404.
const STATUS_BY_CODE: Record<AppointmentErrorCode, HttpStatus> = {
  [AppointmentErrorCode.InvalidTimeRange]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.InvalidDateRange]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.AppointmentNotFound]: HttpStatus.NOT_FOUND,
  [AppointmentErrorCode.PatientNotFound]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.EmployeeNotFound]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.EmployeeBusy]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.PatientBusy]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.OutsideWorkingHours]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.AppointmentInPast]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.AppointmentLocked]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.StatusTransitionNotAllowed]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.StatusNotAllowedNow]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.StatusNotCreatable]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.CancellationReasonRequired]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.AppointmentNotDeletable]: HttpStatus.CONFLICT,
  [AppointmentErrorCode.InvalidDuration]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.OffTimeGrid]: HttpStatus.BAD_REQUEST,
  [AppointmentErrorCode.TooFarAhead]: HttpStatus.CONFLICT,
};

@Catch(
  InvalidTimeRangeError,
  InvalidDateRangeError,
  AppointmentNotFoundError,
  PatientNotFoundError,
  EmployeeNotFoundError,
  EmployeeBusyError,
  PatientBusyError,
  OutsideWorkingHoursError,
  AppointmentInPastError,
  AppointmentLockedError,
  AppointmentNotDeletableError,
  CancellationReasonRequiredError,
  InvalidDurationError,
  OffTimeGridError,
  StatusNotAllowedNowError,
  StatusNotCreatableError,
  StatusTransitionNotAllowedError,
  TooFarAheadError,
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
