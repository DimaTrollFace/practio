import { ScheduleErrorCode } from './schedule-error-code';

export class OverlappingWorkingSlotError extends Error {
  readonly code: ScheduleErrorCode = 'OVERLAPPING_WORKING_SLOT';

  constructor() {
    super('The slot overlaps another working slot on the same day.');
    this.name = 'OverlappingWorkingSlotError';
  }
}
