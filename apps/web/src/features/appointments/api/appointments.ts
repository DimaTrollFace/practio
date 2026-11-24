import { fetchApi, networkError, rtkApi, type components } from '@/shared/api';
import type { Appointment } from '../types/appointment';

export type CreateAppointmentInput =
  components['schemas']['CreateAppointmentRequestDto'];
export type UpdateAppointmentInput =
  components['schemas']['UpdateAppointmentRequestDto'];

// One appointment by id; `LIST` is every cached range of the calendar.
const APPOINTMENT_TAG = 'Appointment';
const LIST = 'LIST';

export const appointmentsApi = rtkApi
  .enhanceEndpoints({ addTagTypes: [APPOINTMENT_TAG] })
  .injectEndpoints({
    endpoints: (build) => ({
      appointment: build.query<Appointment, string>({
        async queryFn(id) {
          try {
            const { data, error, response } = await fetchApi.GET(
              '/api/appointments/{id}',
              { params: { path: { id } } },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        providesTags: (_result, _error, id) => [{ type: APPOINTMENT_TAG, id }],
      }),
      createAppointment: build.mutation<Appointment, CreateAppointmentInput>({
        async queryFn(body) {
          try {
            const { data, error, response } = await fetchApi.POST(
              '/api/appointments',
              { body },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        invalidatesTags: [{ type: APPOINTMENT_TAG, id: LIST }],
      }),
      updateAppointment: build.mutation<
        Appointment,
        { id: string; body: UpdateAppointmentInput }
      >({
        async queryFn({ id, body }) {
          try {
            const { data, error, response } = await fetchApi.PATCH(
              '/api/appointments/{id}',
              { params: { path: { id } }, body },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        invalidatesTags: (_result, _error, { id }) => [
          { type: APPOINTMENT_TAG, id },
          { type: APPOINTMENT_TAG, id: LIST },
        ],
      }),
      deleteAppointment: build.mutation<void, string>({
        async queryFn(id) {
          try {
            // 204: success carries no body, so only the status matters.
            const { error, response } = await fetchApi.DELETE(
              '/api/appointments/{id}',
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
        // Not its own id: an open dialog would refetch it and get a 404.
        invalidatesTags: [{ type: APPOINTMENT_TAG, id: LIST }],
      }),
    }),
  });

export const {
  useAppointmentQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
} = appointmentsApi;
