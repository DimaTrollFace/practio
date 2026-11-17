import { Role, ROLES } from '@practio/permissions';
import { mixed, number, object, string, type InferType } from 'yup';
import type { operations } from '@/shared/api';
import type { ListOrder, SortOrder } from '@/shared/list-state';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '@/shared/ui';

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

const SORT_ORDERS: readonly SortOrder[] = ['asc', 'desc'];

export const isEmployeeSortField = (
  field: string,
): field is EmployeeSortField =>
  (EMPLOYEE_SORT_FIELDS as readonly string[]).includes(field);

// The list order as the API takes it; unknown fields or no direction mean unsorted.
export function toEmployeesSort(orderBy: ListOrder | null): {
  orderBy?: EmployeeSortField;
  order?: SortOrder;
} {
  if (!orderBy?.order || !isEmployeeSortField(orderBy.field)) return {};

  return { orderBy: orderBy.field, order: orderBy.order };
}

// Short keys keep the URL compact: p = page, t = take, oF/oD = order field/direction, r = role.
export const employeesListParamsSchema = object({
  search: string().trim().default(''),
  p: number().integer().min(1).default(1),
  t: number()
    .oneOf(DEFAULT_PAGE_SIZE_OPTIONS)
    .default(DEFAULT_PAGE_SIZE_OPTIONS[0]),
  oF: mixed<EmployeeSortField>().oneOf(EMPLOYEE_SORT_FIELDS),
  oD: mixed<SortOrder>().oneOf(SORT_ORDERS),
  r: mixed<Role>().oneOf(ROLES),
});

export type EmployeesListParams = InferType<typeof employeesListParamsSchema>;

// `null` means any role; the select needs it to show an empty value.
export type EmployeesListFilters = Pick<EmployeesListParams, 'search'> & {
  role: Role | null;
};
