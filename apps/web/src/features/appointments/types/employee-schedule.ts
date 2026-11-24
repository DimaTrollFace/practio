import type { components } from '@/shared/api';

/** One employee's working days in a range, one entry per date in order. */
export type EmployeeSchedule =
  components['schemas']['EmployeeScheduleResponseDto'];
