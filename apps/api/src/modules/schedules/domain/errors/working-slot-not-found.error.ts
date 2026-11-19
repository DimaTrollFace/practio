import { ScheduleErrorCode } from './schedule-error-code';

export class WorkingSlotNotFoundError extends Error {
  readonly code: ScheduleErrorCode = 'WORKING_SLOT_NOT_FOUND';

  constructor() {
    super('The working slot was not found.');
    this.name = 'WorkingSlotNotFoundError';
  }
}
