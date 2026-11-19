import { WorkingSlot } from './working-slot';

// One place to update when WorkingSlot gains a field.
export function buildWorkingSlot(
  overrides: Partial<WorkingSlot> = {},
): WorkingSlot {
  return {
    id: 'slot-1',
    employeeId: 'employee-1',
    dayOfWeek: 1,
    start: 9 * 60,
    end: 18 * 60,
    ...overrides,
  };
}
