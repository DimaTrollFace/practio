import { ScheduleErrorCode } from './schedule-error-code';

export class WorkingSlotOverrideNotFoundError extends Error {
  readonly code: ScheduleErrorCode = 'WORKING_SLOT_OVERRIDE_NOT_FOUND';

  constructor() {
    super('The working slot override was not found.');
    this.name = 'WorkingSlotOverrideNotFoundError';
  }
}
