import { mixed, number, object, string, type InferType } from 'yup';
import type { operations } from '@/shared/api';
import {
  type ListOrder,
  type SortOrder,
  SORT_ORDERS,
  toApiSort,
} from '@/shared/hooks/list-state';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '@/shared/components/pagination';

type ApiSortField = NonNullable<
  NonNullable<
    operations['PatientsController_list']['parameters']['query']
  >['orderBy']
>;

// Fields the patients API sorts by; each matches a sortable column id.
export const PATIENT_SORT_FIELDS = [
  'name',
  'dateOfBirth',
  'createdAt',
] as const satisfies readonly ApiSortField[];

export type PatientSortField = (typeof PATIENT_SORT_FIELDS)[number];

// The list order as the API takes it; unknown fields or no direction mean unsorted.
export const toPatientsSort = (orderBy: ListOrder | null) =>
  toApiSort({ orderBy, fields: PATIENT_SORT_FIELDS });

// Short keys keep the URL compact: p = page, t = take, oF/oD = order field/direction, g = gender id.
export const patientsListParamsSchema = object({
  search: string().trim().default(''),
  p: number().integer().min(1).default(1),
  t: number()
    .oneOf(DEFAULT_PAGE_SIZE_OPTIONS)
    .default(DEFAULT_PAGE_SIZE_OPTIONS[0]),
  oF: mixed<PatientSortField>().oneOf(PATIENT_SORT_FIELDS),
  oD: mixed<SortOrder>().oneOf(SORT_ORDERS),
  // The API rejects a malformed id, so one from a hand-edited URL is dropped.
  g: string().uuid(),
});

export type PatientsListParams = InferType<typeof patientsListParamsSchema>;

// `null` means any gender; the select needs it to show an empty value.
export type PatientsListFilters = Pick<PatientsListParams, 'search'> & {
  gender: string | null;
};
