import { getPageOffset } from '@practio/utils';
import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';
import type { SortOrder } from '@/shared/hooks/list-state';
import type { PatientSortField } from '../model/patients-list-params';
import type { Patient, PatientSource } from '../types/patient';

type PatientResponse = components['schemas']['PatientResponseDto'];
type PatientSourceResponse = components['schemas']['PatientSourceResponseDto'];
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

// Last name first, as the API sorts by name; a missing middle name is skipped.
export function formatPatientName(
  patient: Pick<PatientResponse, 'firstName' | 'lastName' | 'middleName'>,
): string {
  return [patient.lastName, patient.firstName, patient.middleName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
}

export function toPatient(patient: PatientResponse): Patient {
  return { ...patient, name: formatPatientName(patient) };
}

export function toPatientSource(patient: PatientSourceResponse): PatientSource {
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
    patientsSource: build.query<PatientSource[], string>({
      async queryFn(search) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/patients/source',
            { params: { query: { search: search || undefined } } },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: data.map(toPatientSource) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.PatientList],
    }),
    // Select options for the given ids; unknown ids are left out.
    patientsSourceByIds: build.query<PatientSource[], string[]>({
      async queryFn(ids) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/patients/source/by-ids',
            { params: { query: { ids } } },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: data.map(toPatientSource) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.PatientList],
    }),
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
  useLazyPatientsSourceQuery,
  useLazyPatientsSourceByIdsQuery,
  useCreatePatientMutation,
  usePatientQuery,
  useUpdatePatientMutation,
  useDeletePatientMutation,
} = patientsApi;
