import type { SortOrder } from '../../shared/sort-order';

// Optional details are null when unknown.
export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  /** `YYYY-MM-DD`. */
  dateOfBirth: string | null;
  genderId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// The few fields a select needs to show and tell patients apart.
export type PatientSource = Pick<
  Patient,
  'id' | 'firstName' | 'lastName' | 'middleName' | 'dateOfBirth' | 'phone'
>;

export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  middleName?: string | null;
  dateOfBirth?: string | null;
  genderId?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
}

// A field left out keeps its value; null clears an optional one.
export type UpdatePatientInput = Partial<CreatePatientInput>;

export const PATIENT_SORT_FIELDS = [
  'name',
  'dateOfBirth',
  'createdAt',
] as const;
export type PatientSortField = (typeof PATIENT_SORT_FIELDS)[number];

export interface ListPatientsQuery {
  search?: string;
  genderId?: string;
  limit: number;
  offset: number;
  orderBy: PatientSortField;
  order: SortOrder;
}

export interface SearchPatientsSourceQuery {
  search?: string;
  limit: number;
}

export interface PatientsPage {
  items: Patient[];
  total: number;
  limit: number;
  offset: number;
}

// Sent as `code` in a 400 body, so a client can show the error under its field.
export const PATIENT_ERROR_CODES = {
  genderNotFound: 'patient-gender-not-found',
  dateOfBirthFuture: 'patient-date-of-birth-future',
} as const;
export type PatientErrorCode =
  (typeof PATIENT_ERROR_CODES)[keyof typeof PATIENT_ERROR_CODES];

// Clinic calendar days from `from` to `to`, both included, `YYYY-MM-DD`.
export interface PatientsCreatedPeriod {
  from: string;
  to: string;
}

export interface PatientsCreatedOnDate {
  /** The clinic calendar date the patients were added on. */
  date: string;
  count: number;
}
