import type { components } from '@/shared/api';

type PatientName = Pick<
  components['schemas']['PatientResponseDto'],
  'firstName' | 'lastName' | 'middleName'
>;

// Last name first, as the API sorts by name; a missing middle name is skipped.
export function formatPatientName(patient: PatientName): string {
  return [patient.lastName, patient.firstName, patient.middleName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
}
