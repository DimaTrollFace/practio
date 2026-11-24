import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';
import type { Appointment } from '../types/appointment';

export type CreateAppointmentInput =
  components['schemas']['CreateAppointmentRequestDto'];
export type UpdateAppointmentInput =
  components['schemas']['UpdateAppointmentRequestDto'];

/** Clinic dates `from` to `to`, both included, `YYYY-MM-DD`; at most 42 days. */
export interface DateRangeArgs {
  from: string;
  to: string;
}

// Every cached range of the calendar, as the id of an Appointment tag.
const LIST = 'LIST';

export const appointmentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Ordered by date and start time; the calendar filters on the client.
    appointments: build.query<Appointment[], DateRangeArgs>({
      async queryFn({ from, to }) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/appointments',
            { params: { query: { from, to } } },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [{ type: RTK_TAGS.Appointment, id: LIST }],
    }),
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
      providesTags: (_result, _error, id) => [
        { type: RTK_TAGS.Appointment, id },
      ],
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
      invalidatesTags: [{ type: RTK_TAGS.Appointment, id: LIST }],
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
        { type: RTK_TAGS.Appointment, id },
        { type: RTK_TAGS.Appointment, id: LIST },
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
      invalidatesTags: [{ type: RTK_TAGS.Appointment, id: LIST }],
    }),
  }),
});

export const {
  useAppointmentsQuery,
  useAppointmentQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
} = appointmentsApi;
