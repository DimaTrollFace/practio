import type { Role } from '@practio/permissions';
import { getPageOffset } from '@practio/utils';
import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';
import type { SortOrder } from '@/shared/hooks/list-state';
import { formatFullName } from '../utils/format-full-name';
import type { EmployeeSortField } from '../constants/employee-sort-fields';
import type { Employee } from '../types/employee';

type UserListItem = components['schemas']['UserListItemResponseDto'];

export type EmployeesQuery = {
  search: string;
  page: number;
  take: number;
  orderBy?: EmployeeSortField;
  order?: SortOrder;
  role?: Role;
};

export type EmployeesPage = {
  items: Employee[];
  total: number;
};

export function toEmployee(user: UserListItem): Employee {
  return {
    id: user.id,
    name: formatFullName(user),
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

// The employees list, read by the employees page and by every feature that
// picks an employee. The employees feature invalidates RTK_TAGS.EmployeeList
// when it changes one.
export const employeeApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    employees: build.query<EmployeesPage, EmployeesQuery>({
      async queryFn({ search, page, take, orderBy, order, role }) {
        try {
          const { data, error, response } = await fetchApi.GET('/api/users', {
            params: {
              query: {
                search: search || undefined,
                limit: take,
                offset: getPageOffset({ page, take }),
                orderBy,
                order,
                role,
              },
            },
          });

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return {
            data: { items: data.items.map(toEmployee), total: data.total },
          };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.EmployeeList],
    }),
  }),
});

export const { useEmployeesQuery } = employeeApi;
