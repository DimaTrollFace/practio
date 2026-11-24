import { ScheduleErrorCode } from './schedule-error-code';

export class InvalidDateRangeError extends Error {
  readonly code: ScheduleErrorCode = 'INVALID_DATE_RANGE';

  constructor(maxDays: number) {
    super(
      `The period must start on or before its end and span at most ${maxDays} days.`,
    );
    this.name = 'InvalidDateRangeError';
  }
}
