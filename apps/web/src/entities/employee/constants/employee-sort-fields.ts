import type { operations } from '@/shared/api';

type ApiSortField = NonNullable<
  NonNullable<
    operations['UsersController_list']['parameters']['query']
  >['orderBy']
>;

// Fields the users API sorts by; each matches a sortable column id.
export const EMPLOYEE_SORT_FIELDS = [
  'name',
  'email',
  'createdAt',
] as const satisfies readonly ApiSortField[];

export type EmployeeSortField = (typeof EMPLOYEE_SORT_FIELDS)[number];
