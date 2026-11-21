import {
  fetchApi,
  networkError,
  rtkApi,
  type ApiError,
  type components,
} from '@/shared/api';

export type WorkingSlotDto = components['schemas']['WorkingSlotResponseDto'];
export type CreateWorkingSlotInput =
  components['schemas']['CreateWorkingSlotRequestDto'];
export type UpdateWorkingSlotInput =
  components['schemas']['UpdateWorkingSlotRequestDto'];

// The slots of one employee, by employee id: any change refetches the week.
const WORKING_SLOTS_TAG = 'WorkingSlots';

/** The stable `code` the schedules API puts in its error bodies. */
export type ScheduleErrorCode =
  | 'INVALID_TIME_RANGE'
  | 'OVERLAPPING_WORKING_SLOT'
  | 'WORKING_SLOT_NOT_FOUND'
  | 'WORKING_SLOT_OVERRIDE_NOT_FOUND'
  | 'EMPLOYEE_NOT_FOUND';

/** The schedules error code of a failed request, if the body has one. */
export function scheduleErrorCode(error: ApiError): ScheduleErrorCode | null {
  const { data } = error;

  if (
    typeof data === 'object' &&
    data !== null &&
    'code' in data &&
    typeof data.code === 'string'
  ) {
    return data.code as ScheduleErrorCode;
  }

  return null;
}

export const workingSlotsApi = rtkApi
  .enhanceEndpoints({ addTagTypes: [WORKING_SLOTS_TAG] })
  .injectEndpoints({
    endpoints: (build) => ({
      workingSlots: build.query<WorkingSlotDto[], string>({
        async queryFn(userId) {
          try {
            const { data, error, response } = await fetchApi.GET(
              '/api/users/{userId}/working-slots',
              { params: { path: { userId } } },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        providesTags: (_result, _error, userId) => [
          { type: WORKING_SLOTS_TAG, id: userId },
        ],
      }),
      createWorkingSlot: build.mutation<
        WorkingSlotDto,
        { employeeId: string; body: CreateWorkingSlotInput }
      >({
        async queryFn({ employeeId, body }) {
          try {
            const { data, error, response } = await fetchApi.POST(
              '/api/users/{userId}/working-slots',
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
          { type: WORKING_SLOTS_TAG, id: employeeId },
        ],
      }),
      updateWorkingSlot: build.mutation<
        WorkingSlotDto,
        { employeeId: string; slotId: string; body: UpdateWorkingSlotInput }
      >({
        async queryFn({ employeeId, slotId, body }) {
          try {
            const { data, error, response } = await fetchApi.PATCH(
              '/api/users/{userId}/working-slots/{slotId}',
              { params: { path: { userId: employeeId, slotId } }, body },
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
          { type: WORKING_SLOTS_TAG, id: employeeId },
        ],
      }),
      deleteWorkingSlot: build.mutation<
        void,
        { employeeId: string; slotId: string }
      >({
        async queryFn({ employeeId, slotId }) {
          try {
            // 204: success carries no body, so only the status matters.
            const { error, response } = await fetchApi.DELETE(
              '/api/users/{userId}/working-slots/{slotId}',
              { params: { path: { userId: employeeId, slotId } } },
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
          { type: WORKING_SLOTS_TAG, id: employeeId },
        ],
      }),
    }),
  });

/** The action that marks an employee's slots stale, so the board refetches. */
export function invalidateWorkingSlots(employeeId: string) {
  return workingSlotsApi.util.invalidateTags([
    { type: WORKING_SLOTS_TAG, id: employeeId },
  ]);
}

export const {
  useWorkingSlotsQuery,
  useCreateWorkingSlotMutation,
  useUpdateWorkingSlotMutation,
  useDeleteWorkingSlotMutation,
} = workingSlotsApi;
