import { getPageOffset } from '@practio/utils';
import { fetchApi, networkError, rtkApi, type components } from '@/shared/api';
import type { SortOrder } from '@/shared/list-state';
import type { PatientSortField } from '../model/patients-list-params';
import type { Patient, PatientSource } from '../types/patient';

type PatientResponse = components['schemas']['PatientResponseDto'];
type PatientSourceResponse = components['schemas']['PatientSourceResponseDto'];
export type CreatePatientInput =
  components['schemas']['CreatePatientRequestDto'];
export type UpdatePatientInput =
  components['schemas']['UpdatePatientRequestDto'];

// Creating, changing or deleting a patient refreshes every cached page of the list.
const PATIENT_LIST_TAG = 'PatientList';
// One patient, by id: saving it refreshes the patient page.
const PATIENT_TAG = 'Patient';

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

export const patientsApi = rtkApi
  .enhanceEndpoints({ addTagTypes: [PATIENT_LIST_TAG, PATIENT_TAG] })
  .injectEndpoints({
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
        providesTags: [PATIENT_LIST_TAG],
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
        providesTags: [PATIENT_LIST_TAG],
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
        providesTags: [PATIENT_LIST_TAG],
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
        invalidatesTags: [PATIENT_LIST_TAG],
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
        providesTags: (_result, _error, id) => [{ type: PATIENT_TAG, id }],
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
          { type: PATIENT_TAG, id },
          PATIENT_LIST_TAG,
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
        invalidatesTags: [PATIENT_LIST_TAG],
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
