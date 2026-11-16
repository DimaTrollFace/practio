import { mixed, number, object, string, type InferType } from 'yup';
import type { SortOrder } from '@/shared/list-state';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '@/shared/ui';
import type { Employee } from '../types/employee';

// Columns with sorting enabled in use-employees-columns.
export const EMPLOYEE_SORT_FIELDS = [
  'name',
  'staffId',
  'email',
  'role',
  'department',
  'joinedAt',
] as const satisfies readonly (keyof Employee)[];

export type EmployeeSortField = (typeof EMPLOYEE_SORT_FIELDS)[number];

const SORT_ORDERS: readonly SortOrder[] = ['asc', 'desc'];

// Short keys keep the URL compact: p = page, t = take, oF/oD = order field/direction.
export const employeesListParamsSchema = object({
  search: string().trim().default(''),
  p: number().integer().min(1).default(1),
  t: number()
    .oneOf(DEFAULT_PAGE_SIZE_OPTIONS)
    .default(DEFAULT_PAGE_SIZE_OPTIONS[0]),
  oF: mixed<EmployeeSortField>().oneOf(EMPLOYEE_SORT_FIELDS),
  oD: mixed<SortOrder>().oneOf(SORT_ORDERS),
});

export type EmployeesListParams = InferType<typeof employeesListParamsSchema>;

export type EmployeesListFilters = Pick<EmployeesListParams, 'search'>;
