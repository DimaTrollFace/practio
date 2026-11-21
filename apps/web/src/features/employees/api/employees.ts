import type { Role } from '@practio/permissions';
import { getPageOffset } from '@practio/utils';
import {
  fetchApi,
  networkError,
  RTK_TAGS,
  rtkApi,
  type components,
} from '@/shared/api';
import type { SortOrder } from '@/shared/list-state';
import { formatFullName } from '@/shared/session';
import type { EmployeeSortField } from '../model/employees-list-params';
import type { Employee, EmployeeDetails } from '../types/employee';

type UserListItem = components['schemas']['UserListItemResponseDto'];
export type CreateEmployeeInput = components['schemas']['CreateUserRequestDto'];
export type UpdateEmployeeInput = components['schemas']['UpdateUserRequestDto'];

// Creating, changing or deleting an employee refreshes every cached page of the list.
const EMPLOYEE_LIST_TAG = 'EmployeeList';
// One employee, by id: saving it refreshes the employee page.
const EMPLOYEE_TAG = 'Employee';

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

export function toEmployeeDetails(user: UserListItem): EmployeeDetails {
  return {
    ...toEmployee(user),
    firstName: user.firstName,
    lastName: user.lastName,
  };
}

export const employeesApi = rtkApi
  .enhanceEndpoints({ addTagTypes: [EMPLOYEE_LIST_TAG, EMPLOYEE_TAG] })
  .injectEndpoints({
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
        providesTags: [EMPLOYEE_LIST_TAG],
      }),
      createEmployee: build.mutation<Employee, CreateEmployeeInput>({
        async queryFn(body) {
          try {
            const { data, error, response } = await fetchApi.POST(
              '/api/users',
              {
                body,
              },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data: toEmployee(data) };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        invalidatesTags: [EMPLOYEE_LIST_TAG],
      }),
      employee: build.query<EmployeeDetails, string>({
        async queryFn(id) {
          try {
            const { data, error, response } = await fetchApi.GET(
              '/api/users/{id}',
              { params: { path: { id } } },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data: toEmployeeDetails(data) };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        providesTags: (_result, _error, id) => [{ type: EMPLOYEE_TAG, id }],
      }),
      updateEmployee: build.mutation<
        EmployeeDetails,
        { id: string; body: UpdateEmployeeInput }
      >({
        async queryFn({ id, body }) {
          try {
            const { data, error, response } = await fetchApi.PATCH(
              '/api/users/{id}',
              { params: { path: { id } }, body },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data: toEmployeeDetails(data) };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        invalidatesTags: (_result, _error, { id }) => [
          { type: EMPLOYEE_TAG, id },
          // Saving yourself refreshes /me.
          { type: RTK_TAGS.CurrentUser, id },
          EMPLOYEE_LIST_TAG,
        ],
      }),
      deleteEmployee: build.mutation<void, string>({
        async queryFn(id) {
          try {
            // 204: success carries no body, so only the status matters.
            const { error, response } = await fetchApi.DELETE(
              '/api/users/{id}',
              { params: { path: { id } } },
            );

            if (!response.ok) {
              return { error: { code: response.status, data: error } };
            }

            return { data: undefined };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        invalidatesTags: (_result, _error, id) => [
          { type: EMPLOYEE_TAG, id },
          EMPLOYEE_LIST_TAG,
        ],
      }),
    }),
  });

export const {
  useEmployeesQuery,
  useCreateEmployeeMutation,
  useEmployeeQuery,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
} = employeesApi;
