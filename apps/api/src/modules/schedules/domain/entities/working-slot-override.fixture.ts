import { WorkingSlotOverride } from './working-slot-override';

// One place to update when WorkingSlotOverride gains a field.
export function buildWorkingSlotOverride(
  overrides: Partial<WorkingSlotOverride> = {},
): WorkingSlotOverride {
  return {
    id: 'override-1',
    employeeId: 'employee-1',
    date: '2026-11-21',
    start: 10 * 60,
    end: 14 * 60,
    ...overrides,
  };
}
