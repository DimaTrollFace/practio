import {
  type Employee,
  type EmployeeDetails,
  toEmployee,
} from '@/entities/employee';
import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';

type UserListItem = components['schemas']['UserListItemResponseDto'];
export type CreateEmployeeInput = components['schemas']['CreateUserRequestDto'];
export type UpdateEmployeeInput = components['schemas']['UpdateUserRequestDto'];

export function toEmployeeDetails(user: UserListItem): EmployeeDetails {
  return {
    ...toEmployee(user),
    firstName: user.firstName,
    lastName: user.lastName,
  };
}

// Changes to employees. Each one invalidates RTK_TAGS.EmployeeList, so the
// list in entities/employee refetches.
export const employeesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    createEmployee: build.mutation<Employee, CreateEmployeeInput>({
      async queryFn(body) {
        try {
          const { data, error, response } = await fetchApi.POST('/api/users', {
            body,
          });

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: toEmployee(data) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: [RTK_TAGS.EmployeeList, RTK_TAGS.EmployeeSchedules],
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
      providesTags: (_result, _error, id) => [{ type: RTK_TAGS.Employee, id }],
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
        { type: RTK_TAGS.Employee, id },
        // Saving yourself refreshes /me.
        { type: RTK_TAGS.CurrentUser, id },
        RTK_TAGS.EmployeeList,
        RTK_TAGS.EmployeeSchedules,
      ],
    }),
    deleteEmployee: build.mutation<void, string>({
      async queryFn(id) {
        try {
          // 204: success carries no body, so only the status matters.
          const { error, response } = await fetchApi.DELETE('/api/users/{id}', {
            params: { path: { id } },
          });

          if (!response.ok) {
            return { error: { code: response.status, data: error } };
          }

          return { data: undefined };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: (_result, _error, id) => [
        { type: RTK_TAGS.Employee, id },
        RTK_TAGS.EmployeeList,
        RTK_TAGS.EmployeeSchedules,
      ],
    }),
  }),
});

export const {
  useCreateEmployeeMutation,
  useEmployeeQuery,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
} = employeesApi;
