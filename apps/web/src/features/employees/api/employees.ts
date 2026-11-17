import type { Role } from '@practio/permissions';
import { getPageOffset } from '@practio/utils';
import { fetchApi, rtkApi, type components } from '@/shared/api';
import type { SortOrder } from '@/shared/list-state';
import { formatFullName } from '@/shared/session';
import type { EmployeeSortField } from '../model/employees-list-params';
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

export const employeesApi = rtkApi.injectEndpoints({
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
          return { error: { code: 0, data: cause } };
        }
      },
    }),
  }),
});

export const { useEmployeesQuery } = employeesApi;
