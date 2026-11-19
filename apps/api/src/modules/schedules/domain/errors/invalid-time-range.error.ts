import { ScheduleErrorCode } from './schedule-error-code';

export class InvalidTimeRangeError extends Error {
  readonly code: ScheduleErrorCode = 'INVALID_TIME_RANGE';

  constructor() {
    super('The start time must be before the end time.');
    this.name = 'InvalidTimeRangeError';
  }
}
