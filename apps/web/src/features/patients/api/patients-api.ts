import { getPageOffset } from '@practio/utils';
import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';
import type { SortOrder } from '@/shared/hooks/list-state';
import type { PatientSortField } from '../utils/patients-list-params';
import { formatPatientName, type Patient } from '@/entities/patient';

type PatientResponse = components['schemas']['PatientResponseDto'];
export type CreatePatientInput =
  components['schemas']['CreatePatientRequestDto'];
export type UpdatePatientInput =
  components['schemas']['UpdatePatientRequestDto'];

export type PatientsQuery = {
  search: string;
  page: number;
  take: number;
  orderBy?: PatientSortField;
  order?: SortOrder;
  genderId?: string;
};

export type PatientsPage = {
  items: Patient[];
  total: number;
};

export function toPatient(patient: PatientResponse): Patient {
  return { ...patient, name: formatPatientName(patient) };
}

export const patientsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    patients: build.query<PatientsPage, PatientsQuery>({
      async queryFn({ search, page, take, orderBy, order, genderId }) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/patients',
            {
              params: {
                query: {
                  search: search || undefined,
                  limit: take,
                  offset: getPageOffset({ page, take }),
                  orderBy,
                  order,
                  genderId,
                },
              },
            },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return {
            data: { items: data.items.map(toPatient), total: data.total },
          };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.PatientList],
    }),
    // Select options matching the search. Saving a patient refreshes them.
    createPatient: build.mutation<Patient, CreatePatientInput>({
      async queryFn(body) {
        try {
          const { data, error, response } = await fetchApi.POST(
            '/api/patients',
            { body },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: toPatient(data) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: [RTK_TAGS.PatientList],
    }),
    patient: build.query<Patient, string>({
      async queryFn(id) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/patients/{id}',
            { params: { path: { id } } },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: toPatient(data) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: (_result, _error, id) => [{ type: RTK_TAGS.Patient, id }],
    }),
    updatePatient: build.mutation<
      Patient,
      { id: string; body: UpdatePatientInput }
    >({
      async queryFn({ id, body }) {
        try {
          const { data, error, response } = await fetchApi.PATCH(
            '/api/patients/{id}',
            { params: { path: { id } }, body },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: toPatient(data) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: RTK_TAGS.Patient, id },
        RTK_TAGS.PatientList,
      ],
    }),
    deletePatient: build.mutation<void, string>({
      async queryFn(id) {
        try {
          // 204: success carries no body, so only the status matters.
          const { error, response } = await fetchApi.DELETE(
            '/api/patients/{id}',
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
      // Only the list: refetching the deleted patient would 404 on the page
      // that is about to leave, and could flash "not found" first.
      invalidatesTags: [RTK_TAGS.PatientList],
    }),
  }),
});

export const {
  usePatientsQuery,
  useCreatePatientMutation,
  usePatientQuery,
  useUpdatePatientMutation,
  useDeletePatientMutation,
} = patientsApi;
