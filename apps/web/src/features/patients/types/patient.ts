import type { components } from '@/shared/api';

/** One patient as the API sends it, plus the full name the lists show. */
export type Patient = components['schemas']['PatientResponseDto'] & {
  /** Last, first and middle name, the order the API sorts by. */
  name: string;
};
