import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';

export type WorkingSlotOverrideDto =
  components['schemas']['WorkingSlotOverrideResponseDto'];
export type CreateWorkingSlotOverrideInput =
  components['schemas']['CreateWorkingSlotOverrideRequestDto'];
export type UpdateWorkingSlotOverrideInput =
  components['schemas']['UpdateWorkingSlotOverrideRequestDto'];

/** One employee's overrides on clinic dates `from` to `to`, both included. */
export interface WorkingSlotOverridesArgs {
  employeeId: string;
  /** `YYYY-MM-DD` */
  from: string;
  /** `YYYY-MM-DD` */
  to: string;
}

export const workingSlotOverridesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    workingSlotOverrides: build.query<
      WorkingSlotOverrideDto[],
      WorkingSlotOverridesArgs
    >({
      async queryFn({ employeeId, from, to }) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/users/{userId}/working-slot-overrides',
            {
              params: {
                path: { userId: employeeId },
                query: { from, to },
              },
            },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: (_result, _error, { employeeId }) => [
        { type: RTK_TAGS.WorkingSlotOverrides, id: employeeId },
      ],
    }),
    createWorkingSlotOverride: build.mutation<
      WorkingSlotOverrideDto,
      { employeeId: string; body: CreateWorkingSlotOverrideInput }
    >({
      async queryFn({ employeeId, body }) {
        try {
          const { data, error, response } = await fetchApi.POST(
            '/api/users/{userId}/working-slot-overrides',
            { params: { path: { userId: employeeId } }, body },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: (_result, _error, { employeeId }) => [
        { type: RTK_TAGS.WorkingSlotOverrides, id: employeeId },
        RTK_TAGS.EmployeeSchedules,
      ],
    }),
    updateWorkingSlotOverride: build.mutation<
      WorkingSlotOverrideDto,
      {
        employeeId: string;
        overrideId: string;
        body: UpdateWorkingSlotOverrideInput;
      }
    >({
      async queryFn({ employeeId, overrideId, body }) {
        try {
          const { data, error, response } = await fetchApi.PATCH(
            '/api/users/{userId}/working-slot-overrides/{overrideId}',
            { params: { path: { userId: employeeId, overrideId } }, body },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: (_result, _error, { employeeId }) => [
        { type: RTK_TAGS.WorkingSlotOverrides, id: employeeId },
        RTK_TAGS.EmployeeSchedules,
      ],
    }),
    deleteWorkingSlotOverride: build.mutation<
      void,
      { employeeId: string; overrideId: string }
    >({
      async queryFn({ employeeId, overrideId }) {
        try {
          // 204: success carries no body, so only the status matters.
          const { error, response } = await fetchApi.DELETE(
            '/api/users/{userId}/working-slot-overrides/{overrideId}',
            { params: { path: { userId: employeeId, overrideId } } },
          );

          if (!response.ok) {
            return { error: { code: response.status, data: error } };
          }

          return { data: undefined };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: (_result, _error, { employeeId }) => [
        { type: RTK_TAGS.WorkingSlotOverrides, id: employeeId },
        RTK_TAGS.EmployeeSchedules,
      ],
    }),
  }),
});

/** The action that marks an employee's overrides stale, so the board refetches. */
export function invalidateWorkingSlotOverrides(employeeId: string) {
  return workingSlotOverridesApi.util.invalidateTags([
    { type: RTK_TAGS.WorkingSlotOverrides, id: employeeId },
  ]);
}

export const {
  useWorkingSlotOverridesQuery,
  useCreateWorkingSlotOverrideMutation,
  useUpdateWorkingSlotOverrideMutation,
  useDeleteWorkingSlotOverrideMutation,
} = workingSlotOverridesApi;
